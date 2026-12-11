# Project: nearly-binding

## Important
- Be simple in approach
- Work incrementally.  Small simple steps.  Check and validate before moving on.
- Use LATEST apis as of NOW
- Do not over engineer. Add encryption or secrets-management tooling only when the data actually needs it.
- Use 'uv' as Python package manager.  Always 'uv run xxx'.  Always 'uv add xxx', never 'pip install xxx'.
- Favor short modules, short methods and functions.
- When troubleshooting problems, ALWAYS identify root cause BEFORE fixing.
- Be methodical: try one thing, check the result, then move on. This is about pace, not about running tests one by one; run the relevant test file or suite normally.
- Don't jump to conclusions.
- No emoji
- Keep README concise

## Overview
- **What it is:** A web application for Nearly Binding, with three core offerings:
  1. **Document templates** — basic starting-point legal documents that users can find, fill in, modify, and export.
  2. **Pre-legal research** — plain-language background on legal topics so users can prepare before talking to a lawyer.
  3. **Attorney directory** — search and sort attorneys. Baseline listings come from public state bar data; attorneys can pay to claim and enhance their profiles.
- **Audience:** Individuals and businesses of all types (personal matters, LLCs, and other commercial entities).
- **Jurisdiction:** Washington, Oregon, California, and Idaho for now. The plan is to expand to all 50 US states, so keep state lists in one place (e.g. `frontend/src/config/states.ts`) rather than hard-coding them.
- **Not legal advice:** Nearly Binding is not a law firm. Nothing it produces is legal advice or creates an attorney-client relationship.
- **Document catalog:** `catalog.json` in the project root lists the available documents. Read it when a task involves templates.

## Tech Stack
The stack is still being decided. **Keep this section current:** when a tool, framework, or service is adopted (or dropped), update this section in the same change.

| Area | Current choice | Status |
|------|----------------|--------|
| Backend | Python 3.15 + FastAPI in `backend/`; uv for packages; pytest for tests; secrets in `backend/.env` (gitignored) | Adopted |
| AI models | LiteLLM in the backend, calling models through OpenRouter, pinned to Cerebras (no fallback providers). Structured output (strict JSON schema), checked with Pydantic before use | Decided |
| Frontend | Next.js 16 (TypeScript, App Router) in `frontend/`; Vitest for tests | Adopted |
| Database | SQLite via Python's built-in `sqlite3`, created from scratch each time the Docker container starts (no data survives a restart) | Adopted |
| Auth (users & attorney accounts) | User sign-up and sign-in in the backend; method TBD. Attorney accounts later | Decided (users) |
| Payments (attorney profile upgrades) | TBD | Open |
| Document export (PDF) | pdfmake, in the browser (no server round trip; text stays selectable) | Adopted |
| Document export (DOCX) | TBD | Open |
| UI styling | Plain CSS with design-token variables in `frontend/src/app/globals.css`; Inter and Source Serif 4 via `next/font` | Adopted |
| User document storage | Browser only (localStorage) behind a storage interface, until accounts and server storage land | Interim |
| Hosting / deployment | Docker (`backend/Dockerfile`, `compose.yaml`); hosting provider TBD | Adopted (Docker) |

- TODO: The database is rebuilt on every container start, so user accounts are lost on restart. Choose persistent storage before real users sign up.
- **Template source format:** Markdown.
- **Deliverables:** Markdown templates, fillable checklists, a searchable template catalog, an attorney directory, and exported DOCX/PDF packets.

## Directory Structure
- `/templates` — Reusable blank document templates and intake forms
- `/drafts` — Working documents populated with real details. **Always gitignored**; only `.gitkeep` is committed.
- `/scripts` — Helper scripts (e.g., formatting, validation, PDF/DOCX export, data import)
- `catalog.json` — Index of the templates in `/templates`
- `/frontend` — Next.js web app (see `frontend/README.md`). Reads templates from `/templates` at build time and never changes them.

- `/backend` — FastAPI API (uv project, `src/backend/`), SQLite schema in `src/backend/schema.sql`, pytest tests in `tests/`, and its `Dockerfile`
- `compose.yaml` — Runs the backend container (`docker compose up --build`)

## Coding & Drafting Conventions
- **Disclaimers:** Include a standard "Draft for Attorney Review — Not Legal Advice" footer on all generated document templates.
- **Non-editable templates:** Documents whose license forbids changes (e.g., CC BY-ND) are stored byte for byte as published, with no footer added, marked `"editable": false` in `catalog.json`, and listed in `.gitattributes`. The app shows them read-only and displays the disclaimer outside the document. Never edit these files.
- **Placeholders (templates we write):** Use consistent `[BRACKETED_UPPERCASE]` formatting for missing facts or fields to be verified with counsel.
- **Placeholders (imported templates):** Keep source files exactly as published; do not convert their fill-in fields. The app converts each source's style into form fields when a user fills in a template:
  - Common Paper: `<span class="coverpage_link|keyterms_link|orderform_link|businessterms_link">Field</span>` references, plus bracketed defaults on cover pages (e.g., `[1 year(s)]`)
  - Bonterms: capitalized Key Terms defined on a separate Cover Page
  - Statutory forms: the statute's own blanks (`____`, `. . . .`, `(…)`, `….(Name)….`), which must not be reworded
  - Our own templates: `[BRACKETED_UPPERCASE]`
- **Tone & Clarity:** Plain English; flag ambiguous terms or missing statutory details with `TODO:` comments rather than guessing.
- **Third-party content:** Keep the source license and attribution with any imported material, and note when it has been modified (e.g., CC BY 4.0 requires both).

## Attorney Directory Guardrails
- Before importing state bar data, check each bar's terms of use for reuse and automated access; record the source and date of each import.
- Paid profile features must comply with each state's lawyer-advertising rules (WA, OR, CA, ID Rules of Professional Conduct 7.1–7.3). Paid placement must not be presented as a recommendation or referral. Flag open questions with `TODO:` for review.

## Workflow & Task Rules
- **Tasks live in GitHub Issues** (`fitlaunch/nearly-binding`). There is no task file in the repo.
- Work on **one issue at a time**, and only on issues I request (e.g., "work on #7"). Read the issue and its comments before starting.
- If an issue is unclear or its scope changes, ask, and record decisions as a comment on the issue.
- Make changes on a branch named for the issue (`feature/7-short-name`, `docs/7-short-name`, `fix/7-short-name`) and open a pull request against `main` that includes `Closes #7`, so merging closes the issue.
- When asked to create an issue, include a short goal, details, and a "Done when" checklist.
- Do not commit sensitive personal data; confirm `.gitignore` covers `/drafts` and local data files before staging.

## UI Design System & Responsive Layout Rules

### 1. Color Palette (High-Trust Legal Aesthetic)
Use CSS variables or Tailwind theme tokens strictly mapped to these hex values. Do not introduce ad-hoc colors.

- **Backgrounds & Surfaces**
  - App Canvas (Primary Background): `#F8FAFC` (Cool Alabaster — reduces eye strain during long document review)
  - Card / Document Sheet Surface: `#FFFFFF` (Pure White with `1px solid #E2E8F0` border)
  - Subtle Secondary Surface (Sidebars, Table Headers, Metadata): `#F1F5F9`
- **Typography Colors**
  - Primary Text (Headings & Legal Body): `#0F172A` (Deep Ink Slate — high contrast, softer than pure black)
  - Secondary Text (Labels, Dates, Clause Notes): `#475569`
  - Muted / Disabled Text & Placeholders: `#94A3B8`
- **Brand & Interactive Accents**
  - Primary Brand / Action Button: `#1E3A5F` (Legal Navy) | Hover: `#152A45`
  - Interactive Link / Focus Ring: `#2563EB` (Crisp Cobalt)
- **Document Status Badges (Semantic Only)**
  - Executed / Signed / Complete: Text `#166534` on `#DCFCE7` background
  - Draft / In Review / Pending: Text `#92400E` on `#FEF3C7` background
  - Missing / Urgent / Redline Conflict: Text `#991B1B` on `#FEE2E2` background

### 2. Typography & Readability
- **UI Font:** `Inter` or `Plus Jakarta Sans` (clean sans-serif for navigation, tables, metadata, and buttons).
- **Document / Clause Preview Font:** `Source Serif 4` or `Georgia` (optional serif mode for contract body text) at `16px` (`1rem`) minimum with `1.6` line-height.
- **Measure Constraint:** Never let legal prose or clause text span wider than `72ch` (`max-w-3xl`) on desktop screens.

### 3. Responsive Layout Architecture (Mobile-First)
Build all layouts mobile-first using CSS Grid and Flexbox. Zero horizontal page overflow at any viewport width (`360px` to `2560px`).

- **Breakpoints**
  - `base` (`< 768px` — Mobile): Single-column stacked layout.
  - `md` (`768px – 1023px` — Tablet): Collapsible drawer navigation + full-width main workspace.
  - `lg` (`>= 1024px` — Desktop): Persistent multi-pane workspace.

- **App Shell Structure**
  - **Mobile (`< 768px`):** Sticky top header (`56px` height) with hamburger menu trigger + page title + primary CTA icon. Navigation lives in a slide-over drawer. Bottom action bar for primary document actions (Save, Export, Approve) with minimum `44x44px` touch targets.
  - **Desktop (`>= 1024px`):**
    - Left Sidebar (`240px` fixed width): Matter/Case switcher, Document folders, Status filters.
    - Center Workspace (`flex-1`, `min-w-0`): Document list or active document editor/viewer.
    - Right Inspector Panel (`320px` fixed width, collapsible): Clause notes, version history, dates, and counterparty metadata. On screens `< 1280px`, collapse this panel into a toggleable slide-over tab.

- **Responsive Data & Document Components**
  - **Document Lists / Ledgers:** Render as a structured multi-column table on `md:` and larger screens; automatically transform into stacked summary cards on mobile (`< 768px`) so users never have to scroll horizontally.
  - **Forms & Metadata Inputs:** Single-column full-width inputs on mobile; 2-column grid (`grid-cols-2 gap-4`) on `md:` and up.
  - **Modals / Previews:** Full-screen sheet on mobile; centered dialog (`max-w-2xl`) on desktop.

### 4. Implementation Notes
- **Tokens:** The app uses plain CSS, not Tailwind. The palette lives as CSS variables (`--nb-*`) at the top of `frontend/src/app/globals.css`; Tailwind class names above are shorthand for sizes only. Add a color there before using it anywhere.
- **Neutral status:** "Not reviewed" / "Not started" uses Secondary Text `#475569` on Subtle Surface `#F1F5F9`.
- **Contrast:** Muted `#94A3B8` is only 2.6:1 on white and fails WCAG AA for text. Use it only for disabled controls, borders, and decorative marks; use Secondary Text `#475569` for placeholders and small labels.
- **Measure:** `72ch` is the rule (`max-w-3xl` is 768px, which is wider than 72ch of 16px serif text).
- **Fonts:** Loaded with `next/font/google` (Inter, Source Serif 4), which self-hosts them at build time so browsers never contact Google.
- **Action names:** Avoid labels such as "Approve" that could read as legal approval; prefer "Mark reviewed", "Export", "Print".
- TODO: The desktop sidebar's matter/case switcher and document folders need user accounts and document storage (planned). Until then the sidebar holds filters and an outline, and nothing user-entered leaves the browser.