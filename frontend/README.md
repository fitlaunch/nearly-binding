# Nearly Binding web app

The Next.js (TypeScript) front end for Nearly Binding. It currently has one tool: the **Mutual NDA creator** at `/mutual-nda`.

## Run it locally

You need [Node.js](https://nodejs.org) 20.9 or later.

```bash
cd frontend
npm install
npm run dev
```

Then open <http://localhost:3000/mutual-nda>.

Other commands:

| Command | What it does |
|---------|--------------|
| `npm test` | Runs the unit tests (Vitest) |
| `npm run lint` | Checks the code with ESLint |
| `npm run build` then `npm start` | Builds and serves the production version |

## Mutual NDA creator

1. Fill in the form. The agreement updates as you type; blanks still to fill in are highlighted.
2. Turn on **Edit text** to change the wording of your copy directly.
3. **Print** (a print-only layout of just the agreement) or **Download PDF**.

**Privacy:** everything happens in the browser. Nothing you type is sent to a server or saved, so closing the page clears it. The PDF is generated on your computer.

### How it works

- **Source:** the Common Paper Mutual NDA in `../templates/confidentiality/` (cover page and standard terms). The page reads the files when the site is built and never changes them. Each blank on the cover page is marked as a form field in memory (`src/lib/nda/template.ts`). If the template wording changes so a blank can't be found, the build and tests fail rather than leaving it unfilled.
- **Preview:** the Markdown is parsed into a simple document model (`src/lib/document/`) and rendered as HTML. The CC BY 4.0 attribution and the "Draft for Attorney Review — Not Legal Advice" notice are locked, so they can't be edited away.
- **PDF:** [pdfmake](https://pdfmake.github.io/docs/) builds the PDF in the browser from the preview as it stands, edits included. pdfmake was chosen because its PDFs contain real, selectable text (not a picture of the screen), it handles page breaks, tables and a footer on every page, and it needs no server. It loads only when you click **Download PDF**.
- **Governing law states:** listed once in `src/config/states.ts`. Add a state there and the form, checks and document all pick it up.

## Layout

```
src/
├── app/              # Pages: / and /mutual-nda
├── components/       # NdaCreator (page logic), NdaForm, DocumentPartView
├── config/states.ts  # Governing Law states
└── lib/
    ├── document/     # Document model, Markdown parsing, reading the preview back, PDF
    └── nda/          # Mutual NDA template loading, form values, validation
```

Not legal advice: see the [project disclaimer](../README.md#legal-disclaimer).
