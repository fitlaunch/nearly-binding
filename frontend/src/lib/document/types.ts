/**
 * A small, format-neutral model of a document. Templates are parsed into it,
 * the preview renders it as HTML, and the edited preview is read back into it
 * to build the PDF.
 */

export type TextStyle = {
  bold?: boolean;
  italic?: boolean;
  href?: string;
  /** Helper text from the template's `<label>` tags, shown small and grey. */
  hint?: boolean;
};

export type TextRun = { kind: "text"; text: string } & TextStyle;

/** A blank the user fills in, named by key (e.g. `party1.name`). */
export type FieldRun = { kind: "field"; key: string };

export type Inline = TextRun | FieldRun;

export type Block =
  | { kind: "heading"; level: number; content: Inline[] }
  | { kind: "paragraph"; content: Inline[] }
  /** `plain` lists have no bullets (the cover page's checkbox choices). */
  | { kind: "list"; ordered: boolean; start: number; plain: boolean; items: Inline[][] }
  | { kind: "table"; header: Inline[][]; rows: Inline[][][] }
  | { kind: "rule" }
  /** The next block starts on a new page. Carried through the preview as `data-page-break` (see dom.ts). */
  | { kind: "pageBreak" };

export function plainText(content: Inline[]): string {
  return content.map((run) => (run.kind === "text" ? run.text : "")).join("");
}

/**
 * One source file: `body` is the agreement text the user may edit; `notice`
 * is the CC BY 4.0 attribution and attorney-review footer, which stay locked.
 */
export type DocumentPart = { body: Block[]; notice: Block[] };
