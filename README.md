# nearly-binding

A platform for basic legal documents and pre-legal research.

> **🚧 Status: In progress.** This project is under active development and is expected to be complete by **December 9, 2026**. Features, setup steps, and structure below may change before then.

## Overview

nearly-binding helps people draft common, basic legal documents and do preliminary research before speaking with a lawyer. It is meant for individuals and small teams who want a head start on straightforward legal paperwork.

It is **not** a law firm and does **not** replace advice from a licensed attorney. See the [Legal disclaimer](#legal-disclaimer).

## Features

Planned for the initial release:

- **Document templates**: fill-in-the-blank templates for common, basic legal documents
- **Pre-legal research**: plain-language background on legal topics to help you prepare questions for a lawyer

Feature details will be filled in as development progresses.

## Getting started

Setup instructions will be added once the first code lands.

### Prerequisites

_To be documented._

### Installation

```bash
git clone https://github.com/fitlaunch/nearly-binding.git
cd nearly-binding
```

Further install and run steps coming soon.

## Usage

Usage examples and screenshots will be added once the core features are available.

## Project structure

```
nearly-binding/
├── templates/     # Document templates by area of law (Common Paper, Bonterms, statutory forms, and openly licensed templates from many publishers; see templates/LICENSE.txt)
├── catalog.json   # Index of every template: name, description, file, source
├── research/      # Links to official forms, self-help guides, and legal research sources (links.json)
├── scripts/       # Helper scripts (formatting, validation, PDF/DOCX export, data import)
├── drafts/        # Local working documents with real details (gitignored)
├── CLAUDE.md      # Project guide for Claude Code
├── LICENSE
└── README.md
```

`drafts/` is for local use only: everything in it except `.gitkeep` is ignored by git, so personal details never reach GitHub.

This section will be updated as code is added.

## Contributing

Contributions are welcome.

1. Open an issue describing the change you'd like to make.
2. Create a branch from `main` (e.g. `feature/short-description` or `docs/short-description`).
3. Commit your changes with clear messages.
4. Open a pull request against `main` and reference the related issue (e.g. `Closes #7`), so merging closes it.

Planned work is tracked in [GitHub Issues](https://github.com/fitlaunch/nearly-binding/issues).

## Legal disclaimer

nearly-binding provides general information and document templates only. **Nothing in this project is legal advice**, and using it does not create an attorney-client relationship. Laws vary by jurisdiction and change over time. Consult a licensed attorney before relying on any document or information produced here.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
