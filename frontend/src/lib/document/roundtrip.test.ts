// @vitest-environment jsdom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentPartView } from "@/components/DocumentPartView";
import { loadNdaTemplate } from "@/lib/nda/template";
import { defaultValues, fieldDisplay, type NdaValues } from "@/lib/nda/values";
import { domToBlocks } from "./dom";
import { blocksToPdf, PAGE_FOOTER } from "./pdf";
import type { Block } from "./types";

const template = loadNdaTemplate();

const values: NdaValues = {
  ...defaultValues("2026-12-03"),
  mndaTermYears: "2",
  governingLaw: "WA",
  jurisdiction: "courts located in King County, WA",
  party1: { name: "Ada Lovelace", title: "CEO", company: "Analytical Co.", address: "ada@example.com" },
  party2: { name: "Charles Babbage", title: "", company: "", address: "1 Engine Way\nLondon" },
};

/** Renders the document as the page does and returns its root element. */
function renderDocument(): HTMLElement {
  const resolve = (key: string) => fieldDisplay(key, values);
  const part = (p: typeof template.coverPage) =>
    createElement(DocumentPartView, { part: p, resolve, editable: true, onEdit: () => {} });
  const html = renderToStaticMarkup(
    createElement(
      "article",
      null,
      createElement("section", null, part(template.coverPage)),
      createElement("section", { "data-page-break": "" }, part(template.standardTerms)),
    ),
  );
  document.body.innerHTML = html;
  return document.querySelector("article")!;
}

function allText(blocks: Block[]): string {
  return JSON.stringify(blocks);
}

describe("preview → PDF", () => {
  it("carries the filled-in answers into the blocks", () => {
    const text = allText(domToBlocks(renderDocument()));
    for (const expected of ["Ada Lovelace", "Charles Babbage", "1 Engine Way\\nLondon", "Washington", "December 3, 2026", "2 year(s)", "King County"]) {
      expect(text).toContain(expected);
    }
  });

  it("keeps the attribution and attorney-review footer from both parts", () => {
    const text = allText(domToBlocks(renderDocument()));
    expect(text.match(/Draft for Attorney Review — Not Legal Advice\./g)).toHaveLength(2);
    expect(text.match(/free to use under /g)).toHaveLength(2);
  });

  it("picks up the user's text edits, including new lines the browser adds", () => {
    const root = renderDocument();
    const firstTerm = root.querySelector("ol li")!;
    firstTerm.textContent = "Edited introduction.";
    const added = document.createElement("div");
    added.textContent = "A clause the user typed.";
    root.querySelector(".doc-body")!.appendChild(added);

    const text = allText(domToBlocks(root));
    expect(text).toContain("Edited introduction.");
    expect(text).toContain("A clause the user typed.");
    expect(text).not.toContain("allows each party");
  });

  it("keeps loose text left beside paragraphs after deleting across them", () => {
    const body = renderDocument().querySelector(".doc-body")!;
    body.prepend(document.createTextNode("Loose text "), Object.assign(document.createElement("b"), { textContent: "and bold" }));
    const blocks = domToBlocks(body);
    expect(blocks[0]).toEqual({
      kind: "paragraph",
      content: [
        { kind: "text", text: "Loose text " },
        { kind: "text", text: "and bold", bold: true },
      ],
    });
  });

  it("drops the trailing line breaks browsers add while editing", () => {
    document.body.innerHTML = "<article><p>Line one<br>Line two<br></p></article>";
    expect(domToBlocks(document.querySelector("article")!)).toEqual([
      { kind: "paragraph", content: [
        { kind: "text", text: "Line one" },
        { kind: "text", text: "\n" },
        { kind: "text", text: "Line two" },
      ] },
    ]);
  });

  it("starts the Standard Terms on a new page and footers every PDF page", () => {
    const pdf = blocksToPdf(domToBlocks(renderDocument()), "Mutual NDA");
    const content = pdf.content as { pageBreak?: string; text?: unknown }[];
    expect(content.filter((c) => c.pageBreak === "before")).toHaveLength(1);
    expect(content[0].pageBreak).toBeUndefined();

    const footer = (pdf.footer as (page: number, count: number) => { text: string })(2, 5);
    expect(footer.text).toBe(`${PAGE_FOOTER} · Page 2 of 5`);
  });

  it("builds the signature table with equal-length rows", () => {
    const blocks = domToBlocks(renderDocument());
    const table = blocks.find((b) => b.kind === "table");
    expect(table?.kind).toBe("table");
    if (table?.kind !== "table") return;
    expect(table.header).toHaveLength(3);
    for (const row of table.rows) expect(row).toHaveLength(3);
  });
});
