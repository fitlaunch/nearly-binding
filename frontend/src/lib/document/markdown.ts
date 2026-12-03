import { Lexer, type Token, type Tokens } from "marked";
import { plainText, type Block, type DocumentPart, type Inline, type TextStyle as Style } from "./types";

/** `{{key}}` marks a blank to fill in (see `prepareCoverPage`). */
const FIELD_PATTERN = /\{\{([^}]+)\}\}/g;

/** Parses the Markdown used by the templates into blocks. */
export function markdownToBlocks(markdown: string): Block[] {
  return new Lexer({ gfm: true })
    .lex(markdown.replace(/\r\n/g, "\n"))
    .flatMap((token) => toBlock(token) ?? []);
}

/**
 * Parses a template and splits off its closing notice: the CC BY 4.0
 * attribution line, the rule, and the attorney-review footer after it.
 */
export function markdownToPart(markdown: string): DocumentPart {
  const blocks = markdownToBlocks(markdown);
  const rule = blocks.findIndex((b) => b.kind === "rule");
  const attribution = blocks[rule - 1];
  if (
    rule < 1 ||
    attribution.kind !== "paragraph" ||
    !plainText(attribution.content).startsWith("Common Paper Mutual Non-Disclosure Agreement")
  ) {
    throw new Error("Template layout changed: expected the attribution line before the footer rule.");
  }
  return { body: blocks.slice(0, rule - 1), notice: blocks.slice(rule - 1) };
}

function toBlock(token: Token): Block | null {
  switch (token.type) {
    case "heading":
      return { kind: "heading", level: token.depth, content: inlines(token.tokens ?? []) };
    case "paragraph":
      return { kind: "paragraph", content: inlines(token.tokens ?? []) };
    case "list": {
      const list = token as Tokens.List;
      const items = list.items.map(listItem);
      return {
        kind: "list",
        ordered: list.ordered,
        start: typeof list.start === "number" ? list.start : 1,
        plain: items.every((item) => item[0]?.kind === "field" && item[0].key.startsWith("check:")),
        items,
      };
    }
    case "table": {
      const table = token as Tokens.Table;
      const width = table.header.length;
      return {
        kind: "table",
        header: table.header.map((cell) => inlines(cell.tokens)),
        rows: table.rows.map((row) =>
          Array.from({ length: width }, (_, i) => (row[i] ? inlines(row[i].tokens) : [])),
        ),
      };
    }
    case "hr":
      return { kind: "rule" };
    default:
      return null;
  }
}

/** A list item's paragraphs, joined by line breaks. */
function listItem(item: Tokens.ListItem): Inline[] {
  const out: Inline[] = [];
  for (const child of item.tokens) {
    if (child.type !== "text" && child.type !== "paragraph") continue;
    if (out.length) out.push({ kind: "text", text: "\n" });
    const tokens = "tokens" in child && child.tokens ? child.tokens : [];
    out.push(...inlines(tokens));
  }
  return trimStart(out);
}

function inlines(tokens: Token[], inherited: Style = {}): Inline[] {
  const out: Inline[] = [];
  let style = { ...inherited };
  for (const token of tokens) {
    switch (token.type) {
      case "strong":
        out.push(...inlines(token.tokens ?? [], { ...style, bold: true }));
        break;
      case "em":
        out.push(...inlines(token.tokens ?? [], { ...style, italic: true }));
        break;
      case "link":
        out.push(...inlines(token.tokens ?? [], { ...style, href: token.href }));
        break;
      case "br":
        out.push({ kind: "text", text: "\n", ...style });
        break;
      case "html": {
        // The templates use <label> for helper text and <span> for references
        // to Cover Page terms; anything else is dropped.
        const tag = token.text.trim().toLowerCase();
        if (tag.startsWith("<label")) style = { ...style, hint: true };
        else if (tag === "</label>") style = { ...inherited };
        break;
      }
      case "text":
        if ("tokens" in token && token.tokens?.length) out.push(...inlines(token.tokens, style));
        else out.push(...splitFields(decodeEntities(token.text), style));
        break;
      case "escape":
      case "codespan":
        out.push({ kind: "text", text: decodeEntities(token.text), ...style });
        break;
    }
  }
  return out;
}

function splitFields(text: string, style: Style): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(FIELD_PATTERN)) {
    if (match.index > last) out.push({ kind: "text", text: text.slice(last, match.index), ...style });
    out.push({ kind: "field", key: match[1] });
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last), ...style });
  return out;
}

function trimStart(content: Inline[]): Inline[] {
  const first = content[0];
  if (first?.kind === "text") return [{ ...first, text: first.text.trimStart() }, ...content.slice(1)];
  return content;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}
