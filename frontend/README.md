# Nearly Binding web app

The Next.js (TypeScript) front end for Nearly Binding. It has:

- **Home** (`/`): search box, the fill-in tools, and the template library by area.
- **Template catalog** (`/templates`): search and filter every template in `../catalog.json`.
- **Template pages** (`/templates/<name>`): one per template, with its text, source, and license.
- **Mutual NDA creator** (`/mutual-nda`): fill in, edit, print, or download the Common Paper Mutual NDA.

A shared header links them on every page.

## Run it locally

You need [Node.js](https://nodejs.org) 20.9 or later.

```bash
cd frontend
npm install
npm run dev
```

Then open <http://localhost:3000>.

Other commands:

| Command | What it does |
|---------|--------------|
| `npm test` | Runs the unit tests (Vitest) |
| `npm run lint` | Checks the code with ESLint |
| `npm run build` then `npm start` | Builds and serves the production version |

## Template catalog

- **Source:** `../catalog.json` and the files in `../templates/`, read when the site is built. Every template gets its own page, built ahead of time; its address is the template's file name (for example `/templates/advisor-agreement`), so file names must be unique (a test checks).
- **Search and filters:** search words must all appear in the name, description, area, type, or source. Filters cover area, document type, and state; picking a state shows that state's own forms plus templates usable in any state. Filters are saved in the address (for example `/templates?area=employment&state=WA`), so a filtered view can be bookmarked or shared.
- **Labels and tools:** `src/lib/catalog/config.ts` names each area and document type, and lists which templates have a fill-in tool (`CREATORS`). When `catalog.json` gets a new area or type, add it there (a test fails until you do). When a new fill-in tool is built, add its templates to `CREATORS` and they get a **Fill-in form** badge and button.
- **Template text:** rendered from Markdown for reading only. The source files are third-party, so the HTML is cleaned ([sanitize-html](https://github.com/apostrophecms/sanitize-html)) to keep formatting only. Templates marked `editable: false` (CC BY-ND) are shown as published, with the attorney-review notice beside them rather than in the text.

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
├── app/              # Pages: /, /templates, /templates/[slug], /mutual-nda
├── components/       # SiteHeader, TemplateCatalog, NdaCreator (page logic), NdaForm, DocumentPartView
├── config/states.ts  # Governing Law states
└── lib/
    ├── catalog/      # Loading catalog.json, labels for areas and types, search and filters
    ├── document/     # Document model, Markdown parsing, reading the preview back, PDF
    └── nda/          # Mutual NDA template loading, form values, validation
```

Not legal advice: see the [project disclaimer](../README.md#legal-disclaimer).
