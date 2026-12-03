import { EMPTY_CLAUSE, STATUS_LABELS, summarize, type Review } from "./store";

export const DISCLAIMER =
  "Draft for Attorney Review — Not Legal Advice. Nearly Binding is not a law firm, and this checklist does not create an attorney-client relationship.";

export type ExportDocument = { name: string; source: string; license: string };
export type ExportClause = { id: string; number: string; title: string };

/** The review as a Markdown checklist to print, keep, or bring to an attorney. */
export function reviewToMarkdown(doc: ExportDocument, clauses: ExportClause[], review: Review, exportedAt: Date): string {
  const counts = summarize(review, clauses.map((c) => c.id));
  const lines = [
    `# Clause review: ${doc.name}`,
    "",
    `- Template: ${doc.name} (${doc.source}; ${doc.license})`,
    `- Exported: ${exportedAt.toISOString().slice(0, 10)}`,
    `- Progress: ${counts.reviewed} reviewed, ${counts.ask} to ask an attorney, ${counts.concern} with concerns, ${counts.unreviewed} not reviewed (${clauses.length} clauses)`,
    "",
  ];
  for (const clause of clauses) {
    const { status, note } = review.clauses[clause.id] ?? EMPTY_CLAUSE;
    const mark = status === "reviewed" ? "x" : " ";
    lines.push(`- [${mark}] **${clause.number ? `${clause.number}. ` : ""}${escapeInline(clause.title)}** — ${STATUS_LABELS[status]}`);
    for (const line of note.trim().split(/\r?\n/).filter(Boolean)) lines.push(`  > ${line}`);
  }
  lines.push("", "---", "", DISCLAIMER, "");
  return lines.join("\n");
}

function escapeInline(text: string): string {
  return text.replace(/([\\*_`[\]])/g, "\\$1");
}
