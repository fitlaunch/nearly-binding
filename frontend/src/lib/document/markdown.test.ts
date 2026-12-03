import { describe, expect, it } from "vitest";
import { markdownToBlocks, markdownToPart } from "./markdown";
import { plainText, type Block, type Inline } from "./types";

function only(markdown: string): Block {
  const blocks = markdownToBlocks(markdown);
  expect(blocks).toHaveLength(1);
  return blocks[0];
}

function content(markdown: string): Inline[] {
  const block = only(markdown);
  if (block.kind !== "paragraph" && block.kind !== "heading") throw new Error(`Expected text, got ${block.kind}`);
  return block.content;
}

describe("markdownToBlocks", () => {
  it("turns {{key}} into fields between text runs", () => {
    expect(content("Signed by {{party1.name}} on {{effectiveDate}}.")).toEqual([
      { kind: "text", text: "Signed by " },
      { kind: "field", key: "party1.name" },
      { kind: "text", text: " on " },
      { kind: "field", key: "effectiveDate" },
      { kind: "text", text: "." },
    ]);
  });

  it("carries bold, italic, and link styles", () => {
    expect(content("**Bold** *it* [site](https://example.com)")).toEqual([
      { kind: "text", text: "Bold", bold: true },
      { kind: "text", text: " " },
      { kind: "text", text: "it", italic: true },
      { kind: "text", text: " " },
      { kind: "text", text: "site", href: "https://example.com" },
    ]);
  });

  it("marks <label> text as a hint and drops other HTML", () => {
    const runs = content("Purpose <label>How the parties will use it</label> <span>kept</span>");
    expect(runs.find((r) => r.kind === "text" && r.text === "How the parties will use it")).toMatchObject({ hint: true });
    expect(runs.some((r) => r.kind === "text" && r.text.includes("<"))).toBe(false);
    expect(plainText(runs)).toContain("kept");
    expect(runs.find((r) => r.kind === "text" && r.text.includes("kept"))).not.toHaveProperty("hint");
  });

  it("decodes HTML entities instead of showing them", () => {
    expect(plainText(content('AT&T\'s "terms" & 1 < 2'))).toBe('AT&T\'s "terms" & 1 < 2');
  });

  it("parses headings, rules, and numbered lists that start past 1", () => {
    const blocks = markdownToBlocks("## Terms\n\n3. Third\n4. Fourth\n\n---\n");
    expect(blocks.map((b) => b.kind)).toEqual(["heading", "list", "rule"]);
    expect(blocks[0]).toMatchObject({ level: 2 });
    expect(blocks[1]).toMatchObject({ ordered: true, start: 3, plain: false });
  });

  it("marks lists of checkbox fields as plain (no bullets)", () => {
    expect(only("- {{check:a}} Yes\n- {{check:b}} No")).toMatchObject({ kind: "list", plain: true });
  });

  it("pads short table rows to the header width", () => {
    const table = only("| A | B | C |\n|---|---|---|\n| 1 | 2 |\n");
    if (table.kind !== "table") throw new Error("Expected a table");
    expect(table.rows[0]).toHaveLength(3);
  });

  it("accepts Windows line endings", () => {
    expect(markdownToBlocks("# One\r\n\r\nTwo\r\n").map((b) => b.kind)).toEqual(["heading", "paragraph"]);
  });
});

describe("markdownToPart", () => {
  it("splits off the attribution line and footer after the rule", () => {
    const part = markdownToPart(
      "Body text.\n\nCommon Paper Mutual Non-Disclosure Agreement, CC BY 4.0.\n\n---\n\nDraft for Attorney Review",
    );
    expect(part.body.map((b) => b.kind)).toEqual(["paragraph"]);
    expect(part.notice.map((b) => b.kind)).toEqual(["paragraph", "rule", "paragraph"]);
  });

  it("fails loudly when the attribution line is missing", () => {
    expect(() => markdownToPart("Body text.\n\n---\n\nFooter")).toThrow(/Template layout changed/);
    expect(() => markdownToPart("No rule at all.")).toThrow(/Template layout changed/);
  });
});
