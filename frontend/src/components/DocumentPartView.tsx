import type { ClipboardEvent, ReactNode } from "react";
import type { Block, DocumentPart, Inline } from "@/lib/document/types";
import type { FieldDisplay } from "@/lib/nda/values";

/** A blank's current text; `missing` answers are highlighted. */
type FieldResolver = (key: string) => FieldDisplay;

type Props = {
  part: DocumentPart;
  resolve: FieldResolver;
  editable: boolean;
  onEdit: () => void;
};

/**
 * One template file: its agreement text (editable when `editable` is on)
 * followed by its attribution and attorney-review footer, which never are.
 */
export function DocumentPartView({ part, resolve, editable, onEdit }: Props) {
  return (
    <>
      <div
        className="doc-body"
        contentEditable={editable}
        suppressContentEditableWarning
        spellCheck={editable}
        onInput={onEdit}
        onPaste={pastePlainText}
      >
        {renderBlocks(part.body, resolve)}
      </div>
      <div className="doc-notice" contentEditable={false}>
        {renderBlocks(part.notice, resolve)}
      </div>
    </>
  );
}

/**
 * Pastes as plain text, so formatting copied from elsewhere (headings, tables,
 * images, Google Docs' bold wrappers) can't change the document's structure.
 */
function pastePlainText(event: ClipboardEvent<HTMLDivElement>) {
  event.preventDefault();
  // execCommand is deprecated but still the only way to insert text that the
  // browser's own undo (Ctrl+Z) can reverse.
  document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
}

function renderBlocks(blocks: Block[], resolve: FieldResolver): ReactNode[] {
  return blocks.map((block, i) => {
    switch (block.kind) {
      case "heading": {
        const Tag = `h${Math.min(block.level, 6)}` as "h1";
        return <Tag key={i}>{renderInlines(block.content, resolve)}</Tag>;
      }
      case "paragraph":
        return <p key={i}>{renderInlines(block.content, resolve)}</p>;
      case "list": {
        const items = block.items.map((item, j) => <li key={j}>{renderInlines(item, resolve)}</li>);
        return block.ordered ? (
          <ol key={i} start={block.start}>{items}</ol>
        ) : (
          <ul key={i} className={block.plain ? "plain" : undefined}>{items}</ul>
        );
      }
      case "table":
        return (
          <table key={i}>
            <thead>
              <tr>
                {block.header.map((cell, j) => <th key={j}>{renderInlines(cell, resolve)}</th>)}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, j) => (
                <tr key={j}>
                  {row.map((cell, k) => <td key={k}>{renderInlines(cell, resolve)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        );
      case "rule":
        return <hr key={i} />;
      case "pageBreak":
        return null;
    }
  });
}

function renderInlines(content: Inline[], resolve: FieldResolver): ReactNode[] {
  return content.map((run, i) => {
    if (run.kind === "field") {
      const { text, missing } = resolve(run.key);
      return (
        <span key={i} className={missing ? "fill missing" : "fill"}>
          {text}
        </span>
      );
    }
    let node: ReactNode = run.text;
    if (run.italic) node = <em>{node}</em>;
    if (run.bold) node = <strong>{node}</strong>;
    if (run.href) node = <a href={run.href} target="_blank" rel="noopener noreferrer">{node}</a>;
    if (run.hint) node = <span className="hint">{node}</span>;
    return <span key={i}>{node}</span>;
  });
}
