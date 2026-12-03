# Project Tasks — nearly-binding

Task rules are in `CLAUDE.md` under **Workflow & Task Rules**. In short: only act on tasks I request; when one is done, mark it `[x]`, move it to **Done**, and leave a blank task of the same format in its place.

## Top Task
- [ ] **TASK-XXX: [Top Task — title]**
  - **Goal:** [Brief description of what Claude should build]
  - **Acceptance Criteria:**
    - [Specific requirement 1]
    - [Specific requirement 2]

## On Deck Tasks
- [ ] **TASK-XXX: [On Deck Task — title]**
  - **Goal:** [Brief description of what Claude should build]
  - **Acceptance Criteria:**
    - [Specific requirement 1]
    - [Specific requirement 2]

- [ ] **TASK-003: [Next Setup Task — e.g., Document Checklist & Attorney Questions Template]**
  - **Goal:** [Brief description of what Claude should build]
  - **Acceptance Criteria:**
    - [Specific requirement 1]
    - [Specific requirement 2]

- [ ] **TASK-004: [Next Setup Task — e.g., Export / Formatting Script]**
  - **Goal:** [Brief description of what Claude should build]
  - **Acceptance Criteria:**
    - [Specific requirement 1]
    - [Specific requirement 2]

## Done
- [x] **TASK-002: Build a dataset of legal document templates from Common Paper**
  - **Goal:** Use the repos from [Common Paper](https://github.com/CommonPaper) as the source of legal templates that users can retrieve and modify later.
  - **Description:** One-time data curation task. Common Paper's GitHub account has many repos with legal agreement templates that can be copied and modified under a Creative Commons license.
    - Review all of Common Paper's repos and retrieve every Markdown template legal agreement.
    - Save the Markdown files under `/templates`, organized into subfolders by area of law.
    - Create `catalog.json` in the project root listing each document's name, description, and file path (relative to the project root).
    - Add a license file in `/templates` stating that its contents are under CC BY 4.0, crediting Common Paper, and noting that the documents were modified (disclaimer footer added).
  - **Acceptance Criteria:**
    - `/templates` is organized into subfolders by area of law.
    - Every template includes the standard attorney-review disclaimer footer.
    - `catalog.json` has an entry for every template.
    - The license file is present and accurate (license confirmed against each source repo).
  - **Result:** 12 templates from 11 Common Paper repos, in 5 area folders. Each repo held only one version, so no version choice was needed. Common Paper's field references were kept as-is (not converted to `[BRACKETED_UPPERCASE]`).

- [x] **TASK-001: Project Scaffolding & Privacy Guardrails**
  - **Goal:** Set up base folders (`/templates`, `/scripts`, `/drafts`) and ensure `.gitignore` blocks personal/sensitive draft files.
  - **Acceptance Criteria:**
    - Folders exist with `.gitkeep` where needed.
    - `.gitignore` excludes `/drafts/*` (keeping `/drafts/.gitkeep`) and `.env`.
    - `README.md` updated to reflect the folder layout.

- [x] **TASK-000: Initialize Repository & Claude Code Environment**
  - Created `nearly-binding` repo, `.gitignore`, `LICENSE`, `README.md`, shared `.claude/settings.json`, and connected MCP servers.
