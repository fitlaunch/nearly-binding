# Project: nearly-binding

## Overview
- **What it is:** A web application for Nearly Binding, with three core offerings:
  1. **Document templates** — basic starting-point legal documents that users can find, fill in, modify, and export.
  2. **Pre-legal research** — plain-language background on legal topics so users can prepare before talking to a lawyer.
  3. **Attorney directory** — search and sort attorneys. Baseline listings come from public state bar data; attorneys can pay to claim and enhance their profiles.
- **Audience:** Individuals and businesses of all types (personal matters, LLCs, and other commercial entities).
- **Jurisdiction:** Washington, Oregon, California, and Idaho for now. The plan is to expand to all 50 US states, so keep state lists in one place (e.g. `frontend/src/config/states.ts`) rather than hard-coding them.
- **Not legal advice:** Nearly Binding is not a law firm. Nothing it produces is legal advice or creates an attorney-client relationship.

## Tech Stack
The stack is still being decided. **Keep this section current:** when a tool, framework, or service is adopted (or dropped), update this section in the same change.

| Area | Current choice | Status |
|------|----------------|--------|
| Backend | Python + FastAPI | Planned |
| Frontend | Next.js 16 (TypeScript, App Router) in `frontend/`; Vitest for tests | Adopted |
| Database | TBD | Open |
| Auth (users & attorney accounts) | TBD | Open |
| Payments (attorney profile upgrades) | TBD | Open |
| Document export (PDF) | pdfmake, in the browser (no server round trip; text stays selectable) | Adopted |
| Document export (DOCX) | TBD | Open |
| Hosting / deployment | TBD | Open |

- **Template source format:** Markdown.
- **Deliverables:** Markdown templates, fillable checklists, a searchable template catalog, an attorney directory, and exported DOCX/PDF packets.

## Directory Structure
- `/templates` — Reusable blank document templates and intake forms
- `/drafts` — Working documents populated with real details. **Always gitignored**; only `.gitkeep` is committed.
- `/scripts` — Helper scripts (e.g., formatting, validation, PDF/DOCX export, data import)
- `catalog.json` — Index of the templates in `/templates`
- `/frontend` — Next.js web app (see `frontend/README.md`). Reads templates from `/templates` at build time and never changes them.

Add `backend/` (and update this list) when backend code lands.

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
