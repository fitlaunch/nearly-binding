import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import { plainText, type Block, type Inline } from "./types";

/** Printed at the bottom of every PDF page. */
export const PAGE_FOOTER = "Draft for Attorney Review — Not Legal Advice";

const PAGE_MARGIN = 54; // 0.75 inch
const CONTENT_WIDTH = 612 - 2 * PAGE_MARGIN; // US Letter is 612pt wide

/** Builds a pdfmake document from blocks. Pure, so it can be tested. */
export function blocksToPdf(blocks: Block[], title: string): TDocumentDefinitions {
  const content: Content[] = [];
  let breakBefore = false;
  for (const block of blocks) {
    if (block.kind === "pageBreak") {
      breakBefore = content.length > 0;
      continue;
    }
    const item = blockToPdf(block);
    content.push(breakBefore ? ({ ...(item as object), pageBreak: "before" } as Content) : item);
    breakBefore = false;
  }

  return {
    pageSize: "LETTER",
    pageMargins: [PAGE_MARGIN, PAGE_MARGIN, PAGE_MARGIN, PAGE_MARGIN],
    info: { title },
    content,
    defaultStyle: { fontSize: 10, lineHeight: 1.25 },
    footer: (currentPage, pageCount) => ({
      text: `${PAGE_FOOTER} · Page ${currentPage} of ${pageCount}`,
      alignment: "center",
      fontSize: 8,
      color: "#555555",
      margin: [0, 18, 0, 0],
    }),
  };
}

function blockToPdf(block: Exclude<Block, { kind: "pageBreak" }>): Content {
  switch (block.kind) {
    case "heading": {
      const size = [18, 13, 11, 10, 10, 10][block.level - 1] ?? 10;
      return { text: runs(block.content), fontSize: size, bold: true, margin: [0, block.level === 1 ? 0 : 10, 0, 6] };
    }
    case "paragraph":
      return { text: runs(block.content), margin: [0, 0, 0, 8] };
    case "list": {
      const items = block.items.map((item) => ({ text: runs(item), margin: [0, 0, 0, 6] }));
      if (block.ordered) return { ol: items, start: block.start, margin: [0, 0, 0, 8] } as Content;
      return { ul: items, type: block.plain ? "none" : "disc", margin: [0, 0, 0, 8] } as Content;
    }
    case "table": {
      const width = Math.max(block.header.length, ...block.rows.map((row) => row.length));
      const pad = (row: Inline[][]) => Array.from({ length: width }, (_, i) => ({ text: runs(row[i] ?? []) }));
      const body = [pad(block.header).map((cell) => ({ ...cell, bold: true })), ...block.rows.map(pad)];
      return {
        table: {
          headerRows: 1,
          // Never leave the header row alone at the bottom of a page.
          keepWithHeaderRows: 1,
          dontBreakRows: true,
          widths: [130, ...Array(width - 1).fill("*")],
          // Leave room to sign by hand.
          heights: (row: number) =>
            row > 0 && /^(Signature|Date)\b/.test(plainText(block.rows[row - 1][0] ?? []).trim()) ? 30 : "auto",
          body,
        },
        layout: "lightHorizontalLines",
        margin: [0, 4, 0, 12],
      } as Content;
    }
    case "rule":
      return {
        canvas: [{ type: "line", x1: 0, y1: 0, x2: CONTENT_WIDTH, y2: 0, lineWidth: 0.5, lineColor: "#999999" }],
        margin: [0, 8, 0, 10],
      };
  }
}

function runs(content: Inline[]) {
  return content.map((run) => {
    // The PDF is built from the rendered preview, where every field is already text.
    if (run.kind === "field") throw new Error(`Unresolved field in PDF: ${run.key}`);
    return {
      text: run.text,
      bold: run.bold,
      italics: run.italic,
      ...(run.href ? { link: run.href, color: "#1a4d8f", decoration: "underline" as const } : {}),
      ...(run.hint ? { fontSize: 8, color: "#666666" } : {}),
    };
  });
}

/** Generates the PDF in the browser and saves it. Nothing is uploaded. */
export async function downloadPdf(blocks: Block[], title: string, fileName: string): Promise<void> {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(vfs);
  await pdfMake.createPdf(blocksToPdf(blocks, title)).download(fileName);
}
