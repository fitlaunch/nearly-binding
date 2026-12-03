import type { Block, Inline, TextStyle as Style } from "./types";

/**
 * Reads the rendered (and possibly user-edited) preview back into blocks, so
 * the PDF contains exactly what the user sees, edits included.
 *
 * Browsers add their own markup while editing (extra `<div>`s, `<br>`s,
 * `<b>` instead of `<strong>`), so this accepts more than the preview renders.
 */
export function domToBlocks(root: Element): Block[] {
  const blocks: Block[] = [];
  readBlocks(root, blocks);
  return blocks;
}

const BLOCK_TAGS = new Set([
  "ARTICLE", "SECTION", "DIV", "FOOTER", "HEADER", "P",
  "H1", "H2", "H3", "H4", "H5", "H6", "OL", "UL", "LI", "TABLE", "HR", "BLOCKQUOTE",
]);

const isBlock = (node: Node): node is Element => node instanceof Element && BLOCK_TAGS.has(node.tagName);

function readBlocks(container: Element, out: Block[]): void {
  // Text and inline elements sitting directly beside blocks (left behind when
  // a user deletes across paragraphs) are gathered into their own paragraph.
  let loose: Node[] = [];
  const flushLoose = () => {
    if (!loose.length) return;
    const wrapper = container.ownerDocument.createElement("p");
    loose.forEach((node) => wrapper.appendChild(node.cloneNode(true)));
    pushIfText(out, { kind: "paragraph", content: readInlines(wrapper) });
    loose = [];
  };

  for (const node of Array.from(container.childNodes)) {
    if (!isBlock(node)) {
      if (node.nodeType === node.TEXT_NODE || node instanceof Element) loose.push(node);
      continue;
    }
    flushLoose();
    if (node instanceof HTMLElement && node.dataset.pageBreak !== undefined) {
      out.push({ kind: "pageBreak" });
    }
    const tag = node.tagName;
    const heading = /^H([1-6])$/.exec(tag);
    if (heading) {
      pushIfText(out, { kind: "heading", level: Number(heading[1]), content: readInlines(node) });
    } else if (tag === "P" || tag === "BLOCKQUOTE") {
      pushIfText(out, { kind: "paragraph", content: readInlines(node) });
    } else if (tag === "OL" || tag === "UL") {
      const items = Array.from(node.children)
        .filter((li) => li.tagName === "LI")
        .map((li) => readInlines(li))
        .filter(hasText);
      if (items.length) {
        out.push({
          kind: "list",
          ordered: tag === "OL",
          start: Number(node.getAttribute("start") ?? 1) || 1,
          plain: node.classList.contains("plain"),
          items,
        });
      }
    } else if (tag === "TABLE") {
      const rows = Array.from(node.querySelectorAll("tr")).map((tr) =>
        Array.from(tr.children).map((cell) => readInlines(cell)),
      );
      if (rows.length) out.push({ kind: "table", header: rows[0], rows: rows.slice(1) });
    } else if (tag === "HR") {
      out.push({ kind: "rule" });
    } else if (Array.from(node.children).some(isBlock)) {
      readBlocks(node, out);
    } else {
      // A container holding only text, e.g. a line the browser wrapped in a <div>.
      pushIfText(out, { kind: "paragraph", content: readInlines(node) });
    }
  }
  flushLoose();
}

/** A block's text runs, without the trailing line breaks browsers leave behind. */
function readInlines(node: Node, style: Style = {}): Inline[] {
  const out = readRuns(node, style);
  while (out.length && !hasText(out.slice(-1))) out.pop();
  return out;
}

function readRuns(node: Node, style: Style): Inline[] {
  const out: Inline[] = [];
  node.childNodes.forEach((child) => {
    if (child.nodeType === child.TEXT_NODE) {
      const text = child.textContent ?? "";
      if (text) out.push({ kind: "text", text, ...style });
      return;
    }
    if (!(child instanceof Element)) return;
    const tag = child.tagName;
    if (tag === "BR") {
      out.push({ kind: "text", text: "\n", ...style });
    } else if (tag === "STRONG" || tag === "B") {
      out.push(...readRuns(child, { ...style, bold: true }));
    } else if (tag === "EM" || tag === "I") {
      out.push(...readRuns(child, { ...style, italic: true }));
    } else if (tag === "A") {
      out.push(...readRuns(child, { ...style, href: child.getAttribute("href") ?? undefined }));
    } else if (child.classList.contains("hint")) {
      out.push(...readRuns(child, { ...style, hint: true }));
    } else if (isBlock(child)) {
      // A block the browser nested inside a line (e.g. a <div> from pressing
      // Enter) goes on its own line.
      if (out.length) out.push({ kind: "text", text: "\n", ...style });
      out.push(...readInlines(child, style));
      if (child.nextSibling) out.push({ kind: "text", text: "\n", ...style });
    } else {
      out.push(...readRuns(child, style));
    }
  });
  return out;
}

function hasText(content: Inline[]): boolean {
  return content.some((run) => run.kind === "text" && run.text.trim());
}

function pushIfText(out: Block[], block: Block & { content: Inline[] }): void {
  if (hasText(block.content)) out.push(block);
}
