import { describe, expect, it } from "vitest";
import { loadCatalog, readTemplateMarkdown } from "@/lib/catalog/catalog";
import { splitClauses } from "./clauses";
import { DISCLAIMER, reviewToMarkdown } from "./export";
import { browserReviewStore, EMPTY_REVIEW, parseReview, summarize } from "./store";

describe("splitClauses", () => {
  it("splits at the section headings and drops the document title", () => {
    const { mode, clauses } = splitClauses("# Policy\n\nIntro text.\n\n## Purpose\n\nWhy.\n\n### Detail\n\nMore.\n\n## Scope\n\nWho.\n");
    expect(mode).toBe("headings");
    expect(clauses.map((c) => [c.number, c.title])).toEqual([
      ["1", "Introduction"],
      ["2", "Purpose"],
      ["3", "Scope"],
    ]);
    // Deeper headings stay inside their section; the section heading becomes the title, not text.
    expect(clauses[1].markdown).toContain("### Detail");
    expect(clauses[1].markdown).not.toContain("## Purpose");
  });

  it("uses the shallowest heading level that repeats, so a lone subtitle stays in the introduction", () => {
    const { clauses } = splitClauses("# Title\n\n## Subtitle\n\nText.\n\n### One\n\nA.\n\n### Two\n\nB.\n");
    expect(clauses.map((c) => c.title)).toEqual(["Introduction", "One", "Two"]);
    expect(clauses[0].markdown).toContain("## Subtitle");
  });

  it("splits numbered sections and keeps each section's own number", () => {
    const md = "# Terms\n\nPreamble.\n\n1. **Intro**. First.\n2. **Use**. Second.\n\n    Continued.\n\n3. Third clause. More text.\n";
    const { mode, clauses } = splitClauses(md);
    expect(mode).toBe("numbered");
    expect(clauses.map((c) => [c.number, c.title])).toEqual([
      ["", "Introduction"],
      ["1", "Intro"],
      ["2", "Use"],
      ["3", "Third clause"],
    ]);
    expect(clauses[2].markdown).toMatch(/^2\. \*\*Use\*\*/);
    expect(clauses[2].markdown).toContain("Continued.");
  });

  it("splits at numbered bold leads and keeps subsections inside (Bonterms style)", () => {
    const md = "# Cloud Terms\n\n**1. The Agreement**. Text.\n\n**2. Data**.\n\n**2.1.** Use. Sub.\n\n**2.2.** Security. Sub.\n\n**3. Fees**. Text.\n";
    const { mode, clauses } = splitClauses(md);
    expect(mode).toBe("bold");
    expect(clauses.map((c) => [c.number, c.title])).toEqual([
      ["1", "The Agreement"],
      ["2", "Data"],
      ["3", "Fees"],
    ]);
    expect(clauses[1].markdown).toContain("**2.2.** Security");
  });

  it("splits at unnumbered bold leads (lease style)", () => {
    const { mode, clauses } = splitClauses("**Rent.** Due monthly.\n\n**Deposit.** One month.\n\n**Pets.** None.\n");
    expect(mode).toBe("bold");
    expect(clauses.map((c) => c.title)).toEqual(["Rent", "Deposit", "Pets"]);
  });

  it("falls back to one clause per paragraph, skipping rules", () => {
    const { mode, clauses } = splitClauses("First paragraph here.\n\n---\n\nSecond paragraph here.\n");
    expect(mode).toBe("blocks");
    expect(clauses.map((c) => c.title)).toEqual(["First paragraph here", "Second paragraph here"]);
  });

  it("moves our attorney-review footer out of the clauses", () => {
    const { clauses, notice } = splitClauses("## A\n\nText.\n\n## B\n\nText.\n\n---\n\n*Draft for Attorney Review — Not Legal Advice*\n");
    expect(notice).toContain("Not Legal Advice");
    expect(clauses.map((c) => c.markdown).join("")).not.toContain("Not Legal Advice");
  });

  it("gives unique, stable ids and never changes the template text", () => {
    const md = "## Terms\n\nA.\n\n## Terms\n\nB.\n";
    const first = splitClauses(md).clauses;
    expect(new Set(first.map((c) => c.id)).size).toBe(2);
    expect(splitClauses(md).clauses.map((c) => c.id)).toEqual(first.map((c) => c.id));
  });

  it("splits every catalog template into clauses that keep all of its words", () => {
    for (const entry of loadCatalog()) {
      const md = readTemplateMarkdown(entry);
      const { clauses, notice } = splitClauses(md);
      expect(clauses.length, entry.slug).toBeGreaterThan(0);
      expect(new Set(clauses.map((c) => c.id)).size, entry.slug).toBe(clauses.length);
      // Every word of the source survives somewhere: in a clause, a clause title, or the notice.
      const kept = [...clauses.map((c) => `${c.number} ${c.title} ${c.markdown}`), notice ?? ""].join(" ");
      const words = (s: string) => s.match(/[A-Za-z]{4,}/g) ?? [];
      const keptWords = new Set(words(kept));
      // Left out on purpose: YAML front matter (template-engine metadata) and the leading "# Title",
      // which the page already shows as the template's name.
      const body = md
        .replace(/\r\n/g, "\n")
        .replace(/^---\n(?:[^\n]*\n)*?---\n/, "")
        .replace(/^\s*# .*\n/, "");
      const missing = words(body).filter((w) => !keptWords.has(w));
      expect(missing.slice(0, 5), entry.slug).toEqual([]);
    }
  });
});

/** A Storage stand-in for tests. */
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

describe("browserReviewStore", () => {
  const at = () => new Date("2026-12-03T20:00:00Z");

  it("starts empty and returns the same object until something changes", () => {
    const store = browserReviewStore("nda", memoryStorage(), at);
    expect(store.get()).toEqual(EMPTY_REVIEW);
    expect(store.get()).toBe(store.get());
  });

  it("saves per template, notifies listeners, and survives a reload", () => {
    const storage = memoryStorage();
    const store = browserReviewStore("nda", storage, at);
    let calls = 0;
    store.subscribe(() => calls++);
    store.setClause("1-intro", { status: "ask", note: "Who signs?" });
    expect(calls).toBe(1);
    expect(store.get()).toEqual({ updatedAt: "2026-12-03T20:00:00.000Z", clauses: { "1-intro": { status: "ask", note: "Who signs?" } } });

    const reopened = browserReviewStore("nda", storage, at);
    expect(reopened.get().clauses["1-intro"].note).toBe("Who signs?");
    expect(browserReviewStore("lease", storage, at).get()).toEqual(EMPTY_REVIEW);
  });

  it("drops clauses set back to Not reviewed with no note, and clears everything", () => {
    const storage = memoryStorage();
    const store = browserReviewStore("nda", storage, at);
    store.setClause("a", { status: "reviewed", note: "" });
    store.setClause("b", { status: "concern", note: "" });
    store.setClause("a", { status: "unreviewed", note: "  " });
    expect(Object.keys(store.get().clauses)).toEqual(["b"]);
    store.clear();
    expect(store.get()).toEqual(EMPTY_REVIEW);
    expect(storage.length).toBe(0);
  });

  it("keeps working in memory when storage is blocked", () => {
    const blocked = memoryStorage();
    blocked.getItem = () => {
      throw new Error("SecurityError");
    };
    blocked.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    const store = browserReviewStore("nda", blocked, at);
    store.setClause("a", { status: "reviewed", note: "ok" });
    expect(store.get().clauses.a.status).toBe("reviewed");
  });

  it("ignores malformed or tampered data", () => {
    expect(parseReview("not json")).toEqual(EMPTY_REVIEW);
    expect(parseReview("null")).toEqual(EMPTY_REVIEW);
    expect(
      parseReview(JSON.stringify({ updatedAt: 5, clauses: { a: { status: "approved" }, b: { status: "ask", note: 3 }, c: null } })),
    ).toEqual({ updatedAt: null, clauses: { b: { status: "ask", note: "" } } });
  });

  it("counts statuses, treating clauses with no entry as not reviewed", () => {
    const review = parseReview(JSON.stringify({ clauses: { a: { status: "reviewed" }, b: { status: "ask" }, gone: { status: "concern" } } }));
    expect(summarize(review, ["a", "b", "c"])).toEqual({ unreviewed: 1, reviewed: 1, ask: 1, concern: 0 });
  });
});

describe("reviewToMarkdown", () => {
  const doc = { name: "Mutual NDA", source: "Common Paper", license: "CC BY 4.0" };
  const clauses = [
    { id: "a", number: "1", title: "Purpose", markdown: "" },
    { id: "b", number: "", title: "Use *and* [Protection]", markdown: "" },
    { id: "c", number: "3", title: "Term", markdown: "" },
  ];
  const review = parseReview(
    JSON.stringify({ clauses: { a: { status: "reviewed", note: "" }, b: { status: "ask", note: "Line one\n\nLine two" } } }),
  );
  const markdown = reviewToMarkdown(doc, clauses, review, new Date("2026-12-03T12:00:00Z"));

  it("lists every clause with its status, checking off reviewed ones", () => {
    expect(markdown).toContain("# Clause review: Mutual NDA");
    expect(markdown).toContain("- Exported: 2026-12-03");
    expect(markdown).toContain("1 reviewed, 1 to ask an attorney, 0 with concerns, 1 not reviewed (3 clauses)");
    expect(markdown).toContain("- [x] **1. Purpose** — Reviewed");
    expect(markdown).toContain("- [ ] **Use \\*and\\* \\[Protection\\]** — Ask an attorney");
    expect(markdown).toContain("- [ ] **3. Term** — Not reviewed");
  });

  it("quotes notes under their clause and ends with the disclaimer", () => {
    expect(markdown).toContain("  > Line one\n  > Line two");
    expect(markdown.trimEnd().endsWith(DISCLAIMER)).toBe(true);
    expect(DISCLAIMER).toMatch(/^Draft for Attorney Review — Not Legal Advice/);
  });
});
