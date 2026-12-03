---
template_id: openagreements-closing-checklist
title: Closing Checklist
document:
  title: Closing Checklist
  version: "2.1"
  license: CC0-1.0
---

# {deal_name} — Closing Checklist

Updated: {updated_at}

## Documents

| ID | Title | Link | Status | Responsible |
| --- | --- | --- | --- | --- |
| {FOR d IN documents}{$d.entry_id} | {$d.title} | {$d.link} | {$d.status} | {$d.responsible}{END-FOR d} |

## Action Items

| ID | Description | Status | Assigned To | Due Date |
| --- | --- | --- | --- | --- |
| {FOR a IN action_items}{$a.item_id} | {$a.description} | {$a.status} | {$a.assigned_to} | {$a.due_date}{END-FOR a} |

## Open Issues

| ID | Title | Status | Summary | Citation |
| --- | --- | --- | --- | --- |
| {FOR i IN open_issues}{$i.issue_id} | {$i.title} | {$i.status} | {$i.summary} | {$i.citation}{END-FOR i} |

---

**Draft for Attorney Review — Not Legal Advice.** This template is general information provided by Nearly Binding. It is not legal advice and does not create an attorney-client relationship. Have a licensed attorney review it before you rely on it.

*Source: OpenAgreements, [original](https://github.com/open-agreements/open-agreements/tree/main/templates/openagreements-cc0-1.0/openagreements-closing-checklist), retrieved 2026-11-14, via the [goHeather open contract library](https://github.com/goheather/contract-templates). License: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). OpenAgreements Closing Checklist. Licensed under CC0 1.0. Earlier changes noted by goHeather: Text taken verbatim from template.md in the OpenAgreements repository (https://github.com/open-agreements/open-agreements/tree/main/templates/openagreements-cc0-1.0/openagreements-closing-checklist); OpenAgreements' own {field} and [[term]] markup is left exactly as published. goHeather added nothing and removed nothing; this Markdown file is the publisher's file. The publisher's file opens with its own metadata block and uses docx-templates loop tags ({FOR ...}{END-FOR}), both reproduced as published. Modified by Nearly Binding: goHeather's metadata header removed and this footer added; the template text is otherwise unchanged. Links to other files in the original may not work here.*
