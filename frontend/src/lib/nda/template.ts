import { readFileSync } from "node:fs";
import path from "node:path";
import { markdownToPart } from "@/lib/document/markdown";
import type { DocumentPart } from "@/lib/document/types";

/**
 * The Common Paper Mutual NDA from the repo's template library. The files are
 * read at build time and never changed; blanks are marked on a copy in memory.
 */
const TEMPLATE_DIR = path.join(process.cwd(), "..", "templates", "confidentiality");

export type NdaTemplate = { coverPage: DocumentPart; standardTerms: DocumentPart };

/**
 * Each of the Cover Page's own fill-in spots, replaced with a `{{field}}`
 * marker. Every line must appear exactly once, so a change to the template
 * fails the build instead of silently leaving a blank unfilled.
 */
const COVER_PAGE_FIELDS: [find: string, replace: string][] = [
  ["[Evaluating whether to enter into a business relationship with the other party.]", "{{purpose}}"],
  ["[Today’s date]", "{{effectiveDate}}"],
  [
    "- [x]     Expires [1 year(s)] from Effective Date.",
    "- {{check:mndaTerm:expires}} Expires {{mndaTermYears}} from Effective Date.",
  ],
  [
    "- [ ]     Continues until terminated in accordance with the terms of the MNDA.",
    "- {{check:mndaTerm:untilTerminated}} Continues until terminated in accordance with the terms of the MNDA.",
  ],
  [
    "- [x]     [1 year(s)] from Effective Date, but in the case of trade secrets",
    "- {{check:confidentiality:years}} {{confidentialityYears}} from Effective Date, but in the case of trade secrets",
  ],
  ["- [ ]     In perpetuity.", "- {{check:confidentiality:perpetual}} In perpetuity."],
  ["Governing Law: [Fill in state]", "Governing Law: {{governingLaw}}"],
  [
    "Jurisdiction: [Fill in city or county and state, i.e. “courts located in New Castle, DE”]",
    "Jurisdiction: {{jurisdiction}}",
  ],
  [
    "List any modifications to the MNDA\n",
    "<label>List any modifications to the MNDA</label>\n\n{{modifications}}\n",
  ],
  ["| Print Name | |\n", "| Print Name | {{party1.name}} | {{party2.name}} |\n"],
  ["| Title | | |\n", "| Title | {{party1.title}} | {{party2.title}} |\n"],
  ["| Company | | |\n", "| Company | {{party1.company}} | {{party2.company}} |\n"],
  [
    "| Notice Address <label>Use either email or postal address</label> | | |\n",
    "| Notice Address <label>Use either email or postal address</label> | {{party1.address}} | {{party2.address}} |\n",
  ],
];

export function prepareCoverPage(markdown: string): string {
  let out = markdown.replace(/\r\n/g, "\n"); // The find strings use \n line endings.
  for (const [find, replace] of COVER_PAGE_FIELDS) {
    const count = out.split(find).length - 1;
    if (count !== 1) {
      throw new Error(`Cover Page template changed: expected "${find.trim()}" once, found ${count}.`);
    }
    out = out.replace(find, () => replace);
  }
  return out;
}

export function buildNdaTemplate(coverMarkdown: string, termsMarkdown: string): NdaTemplate {
  return {
    coverPage: markdownToPart(prepareCoverPage(coverMarkdown)),
    standardTerms: markdownToPart(termsMarkdown),
  };
}

export function loadNdaTemplate(): NdaTemplate {
  const read = (name: string) => readFileSync(path.join(TEMPLATE_DIR, name), "utf8");
  return buildNdaTemplate(read("mutual-nda-cover-page.md"), read("mutual-nda-standard-terms.md"));
}
