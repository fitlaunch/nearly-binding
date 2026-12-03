import { Lexer, type Token, type Tokens } from "marked";

/** One reviewable piece of a template, as Markdown taken verbatim from the source file. */
export type Clause = {
  /** Stable within a template version, e.g. `3-confidentiality`. Used as the storage key and anchor. */
  id: string;
  /** The template's own number when it has one ("5"), otherwise the clause's position. */
  number: string;
  title: string;
  markdown: string;
};

export type SplitTemplate = {
  clauses: Clause[];
  /** Attribution and attorney-review footer after the closing rule, shown once below the clauses. */
  notice: string | null;
};

/**
 * How a template is divided, in order of preference:
 * 1. section headings (Common Paper cover pages, policies, consents),
 * 2. top-level numbered sections (Common Paper standard terms),
 * 3. paragraphs that open with bold text (Bonterms "**1. The Agreement**.", leases "**Rent.**"),
 * 4. otherwise each paragraph, list, or table.
 */
export type SplitMode = "headings" | "numbered" | "bold" | "blocks";

const MIN_SECTIONS = 2;
const MAX_TITLE = 90;

/** Splits a template into clauses without changing any of its text. */
export function splitClauses(markdown: string): SplitTemplate & { mode: SplitMode } {
  // YAML front matter (template-engine metadata, e.g. OpenAgreements) isn't document text.
  const source = markdown.replace(/\r\n/g, "\n").replace(FRONT_MATTER, "");
  let tokens: Token[] = new Lexer({ gfm: true }).lex(source);

  // The document title is already the page heading.
  const firstContent = tokens.findIndex((t) => t.type !== "space");
  if (tokens[firstContent]?.type === "heading" && (tokens[firstContent] as Tokens.Heading).depth === 1) {
    tokens = tokens.slice(firstContent + 1);
  }

  const { body, notice } = splitNotice(tokens);
  const mode = chooseMode(body);
  const drafts = mode === "numbered" ? byNumberedItems(body) : byBoundaries(body, mode);

  const used = new Set<string>();
  const kept = drafts
    // A heading with nothing under it (e.g. a closing link) keeps its own text, links included.
    .map((d) => (!d.markdown.trim() && d.headingRaw ? { ...d, markdown: d.headingRaw } : d))
    .filter((d) => d.markdown.trim());
  // When the template numbers its own sections, unnumbered parts (an introduction) stay unnumbered.
  const ownNumbers = kept.some((d) => d.number !== null);
  const clauses = kept
    .map((d, i) => {
      const number = d.number ?? (ownNumbers ? "" : String(i + 1));
      const title = cleanTitle(d.title, !d.fromHeading) || `Part ${i + 1}`;
      let id = `${i + 1}-${slugify(title)}`;
      while (used.has(id)) id += "-x";
      used.add(id);
      return { id, number, title, markdown: d.markdown.trim() + "\n" };
    });

  if (!clauses.length && markdown.trim()) {
    clauses.push({ id: "1-full-text", number: "1", title: "Full text", markdown: markdown.trim() + "\n" });
  }
  return { clauses, notice, mode };
}

/** In "blocks" mode, the token types that start a clause; rules, HTML, and blank lines join the previous one. */
const STARTS_BLOCK_CLAUSE = new Set(["paragraph", "heading", "list", "table", "blockquote", "code"]);

/** `---` on the first line, then `key: value` lines, then `---`. */
const FRONT_MATTER = /^---\n(?:[^\n]*\n)*?---\n/;

/** `fromHeading`: the title is a removed heading, so it stays whole (it isn't repeated in the text). */
type Draft = { number: string | null; title: string; markdown: string; fromHeading?: boolean; headingRaw?: string };

/** Our attorney-review footer (and the attribution before it) sits after the last rule. */
function splitNotice(tokens: Token[]): { body: Token[]; notice: string | null } {
  const rule = tokens.findLastIndex((t) => t.type === "hr");
  if (rule < 0) return { body: tokens, notice: null };
  const after = tokens.slice(rule + 1).map((t) => t.raw).join("");
  if (!/not legal advice/i.test(after)) return { body: tokens, notice: null };
  return { body: tokens.slice(0, rule), notice: after.trim() + "\n" };
}

function chooseMode(tokens: Token[]): SplitMode {
  const depth = sectionDepth(tokens);
  if (depth !== null && tokens.filter((t) => isHeading(t, depth)).length >= MIN_SECTIONS) return "headings";
  const items = tokens
    .filter((t): t is Tokens.List => t.type === "list" && (t as Tokens.List).ordered)
    .reduce((n, list) => n + list.items.length, 0);
  if (items >= MIN_SECTIONS + 1) return "numbered";
  if (tokens.filter((t) => boldLead(t, numberedLeads(tokens)) !== null).length >= MIN_SECTIONS + 1) return "bold";
  return "blocks";
}

/**
 * The shallowest heading level used at least twice: each of those starts a
 * clause, and deeper headings stay inside. A lone higher heading (a subtitle)
 * then falls into the introduction.
 */
function sectionDepth(tokens: Token[]): number | null {
  const counts = new Map<number, number>();
  for (const t of tokens) if (t.type === "heading") counts.set((t as Tokens.Heading).depth, (counts.get((t as Tokens.Heading).depth) ?? 0) + 1);
  const depths = [...counts].filter(([, n]) => n >= MIN_SECTIONS).map(([d]) => d);
  return depths.length ? Math.min(...depths) : null;
}

const isHeading = (t: Token, depth: number) => t.type === "heading" && (t as Tokens.Heading).depth === depth;

/** True when the bold leads are numbered ("**1. The Agreement**"), so "**5.1.**" subsections stay inside "5". */
function numberedLeads(tokens: Token[]): boolean {
  return tokens.filter((t) => t.type === "paragraph" && /^\*\*\d+\.?\s+[^\d*]/.test(t.raw)).length >= MIN_SECTIONS + 1;
}

/** The bold text a paragraph opens with, if it marks a new clause. */
function boldLead(t: Token, numberedOnly: boolean): string | null {
  if (t.type !== "paragraph") return null;
  const match = /^\*\*(.+?)\*\*/.exec(t.raw);
  if (!match) return null;
  const lead = match[1].trim();
  if (numberedOnly && !/^\d+\.?\s+[^\d]/.test(lead)) return null;
  return lead;
}

function byBoundaries(tokens: Token[], mode: SplitMode): Draft[] {
  const depth = sectionDepth(tokens);
  const numbered = numberedLeads(tokens);
  const drafts: Draft[] = [];
  let current: Draft | null = null;
  const start = (draft: Draft) => {
    current = draft;
    drafts.push(draft);
  };

  for (const t of tokens) {
    if (mode === "headings" && depth !== null && isHeading(t, depth)) {
      // The heading becomes the clause title, so it isn't repeated in the clause text.
      const { number, title } = splitNumber(inlineText((t as Tokens.Heading).text));
      start({ number, title, markdown: "", fromHeading: true, headingRaw: t.raw });
      continue;
    }
    if (mode === "bold") {
      const lead = boldLead(t, numbered);
      if (lead !== null) {
        const { number, title } = splitNumber(inlineText(lead));
        start({ number, title, markdown: t.raw });
        continue;
      }
    }
    if (mode === "blocks" && STARTS_BLOCK_CLAUSE.has(t.type) && firstWords(t)) {
      start({ number: null, title: firstWords(t), markdown: t.raw });
      continue;
    }
    if (!current) {
      if (t.type === "space") continue;
      start({ number: null, title: "Introduction", markdown: "" });
    }
    current!.markdown += t.raw;
  }
  return drafts;
}

function byNumberedItems(tokens: Token[]): Draft[] {
  const drafts: Draft[] = [];
  let current: Draft | null = null;
  for (const t of tokens) {
    if (t.type === "list" && (t as Tokens.List).ordered) {
      const list = t as Tokens.List;
      const first = typeof list.start === "number" ? list.start : 1;
      list.items.forEach((item, i) => {
        // Keep the source's own number so the clause renders as "5." on its own.
        const raw = item.raw.trimEnd() + "\n\n";
        const lead = /^\*\*(.+?)\*\*/.exec(item.text.trim())?.[1];
        current = { number: String(first + i), title: lead ? inlineText(lead) : firstSentence(item.text), markdown: raw };
        drafts.push(current);
      });
      continue;
    }
    if (!current) {
      if (t.type === "space") continue;
      current = { number: null, title: "Introduction", markdown: "" };
      drafts.push(current);
    }
    current.markdown += t.raw;
  }
  return drafts;
}

/** "5. Data" → number "5", title "Data". */
function splitNumber(text: string): { number: string | null; title: string } {
  const match = /^(?:Section\s+)?(\d+(?:\.\d+)*)\.?\s+(.+)$/i.exec(text.trim());
  return match ? { number: match[1], title: match[2] } : { number: null, title: text };
}

/** Markdown inline text without emphasis markers, tags, or link targets. */
function inlineText(text: string): string {
  return text
    .replace(/<[^>]+>/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function firstSentence(text: string): string {
  const plain = inlineText(text.split("\n")[0]);
  const end = plain.search(/[.:;](\s|$)/);
  return end > 0 ? plain.slice(0, end) : plain;
}

function firstWords(t: Token): string {
  if (t.type === "table") return "Table";
  const plain = inlineText("text" in t && typeof t.text === "string" ? t.text : t.raw).replace(/^[-*+\d.)\s]+/, "");
  const words = plain.split(" ");
  return words.length > 10 ? `${words.slice(0, 10).join(" ")}…` : plain;
}

function cleanTitle(title: string, shorten: boolean): string {
  const trimmed = title.replace(/[\s.:;,–—-]+$/, "").trim();
  return shorten && trimmed.length > MAX_TITLE ? `${trimmed.slice(0, MAX_TITLE - 1).trimEnd()}…` : trimmed;
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40)
      .replace(/-$/, "") || "clause"
  );
}
