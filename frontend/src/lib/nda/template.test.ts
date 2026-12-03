import { describe, expect, it } from "vitest";
import { plainText, type Block, type Inline } from "@/lib/document/types";
import { loadNdaTemplate, prepareCoverPage } from "./template";
import { defaultValues, fieldDisplay, formatDate, validate } from "./values";

const template = loadNdaTemplate();

function fieldKeys(blocks: Block[]): string[] {
  const keys: string[] = [];
  const visit = (content: Inline[]) =>
    content.forEach((run) => run.kind === "field" && keys.push(run.key));
  for (const block of blocks) {
    if (block.kind === "heading" || block.kind === "paragraph") visit(block.content);
    if (block.kind === "list") block.items.forEach(visit);
    if (block.kind === "table") [block.header, ...block.rows].flat().forEach(visit);
  }
  return keys;
}

describe("Mutual NDA template", () => {
  it("marks every Cover Page blank as a field", () => {
    expect(fieldKeys(template.coverPage.body).sort()).toEqual(
      [
        "check:confidentiality:perpetual",
        "check:confidentiality:years",
        "check:mndaTerm:expires",
        "check:mndaTerm:untilTerminated",
        "confidentialityYears",
        "effectiveDate",
        "governingLaw",
        "jurisdiction",
        "modifications",
        "mndaTermYears",
        "party1.address",
        "party1.company",
        "party1.name",
        "party1.title",
        "party2.address",
        "party2.company",
        "party2.name",
        "party2.title",
        "purpose",
      ].sort(),
    );
  });

  it("knows how to display every field", () => {
    const values = defaultValues("2026-12-03");
    for (const key of fieldKeys(template.coverPage.body)) {
      expect(() => fieldDisplay(key, values)).not.toThrow();
    }
  });

  it("leaves no bracketed template defaults on the Cover Page", () => {
    const text = JSON.stringify(template.coverPage.body);
    expect(text).not.toMatch(/\[(Fill in|Today|1 year|Evaluating)/);
  });

  it("keeps the attribution and attorney-review footer in each part's locked notice", () => {
    for (const part of [template.coverPage, template.standardTerms]) {
      const text = part.notice
        .map((b) => (b.kind === "paragraph" ? plainText(b.content) : ""))
        .join("\n");
      expect(text).toContain("CC BY 4.0");
      expect(text).toContain("Draft for Attorney Review — Not Legal Advice.");
      expect(JSON.stringify(part.body)).not.toContain("Draft for Attorney Review");
    }
  });

  it("parses all 11 numbered Standard Terms", () => {
    const list = template.standardTerms.body.find((b) => b.kind === "list");
    expect(list?.kind === "list" && list.ordered && list.items.length).toBe(11);
  });

  it("fails loudly if a Cover Page blank is missing", () => {
    expect(() => prepareCoverPage("# Mutual Non-Disclosure Agreement\n")).toThrow(/template changed/);
  });
});

describe("fieldDisplay", () => {
  const values = defaultValues("2026-12-03");

  it("formats the effective date and years", () => {
    expect(fieldDisplay("effectiveDate", values).text).toBe("December 3, 2026");
    expect(fieldDisplay("mndaTermYears", { ...values, mndaTermYears: "3" }).text).toBe("3 year(s)");
  });

  it("blanks the years when the other option is chosen", () => {
    const perpetual = { ...values, confidentiality: "perpetual" as const };
    expect(fieldDisplay("confidentialityYears", perpetual)).toEqual({ text: "____ year(s)", missing: false });
    expect(fieldDisplay("check:confidentiality:perpetual", perpetual).text).toBe("[X]");
  });

  it("shows a placeholder for missing required answers", () => {
    expect(fieldDisplay("party2.name", values)).toEqual({ text: "[Party 2 print name]", missing: true });
    expect(fieldDisplay("governingLaw", { ...values, governingLaw: "OR" }).text).toBe("Oregon");
  });

  it("rejects partial or impossible dates", () => {
    for (const date of ["0026-12-03", "2026-02-31", ""]) {
      expect(formatDate(date)).toBe("");
      expect(validate({ ...values, effectiveDate: date }).effectiveDate).toBeDefined();
    }
    expect(formatDate("2028-02-29")).toBe("February 29, 2028");
  });
});
