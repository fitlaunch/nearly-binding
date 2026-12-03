---
template_id: openagreements-working-group-list
title: Working Group List
document:
  title: Working Group List
  version: "1.0"
  license: CC0-1.0
---

# {deal_name} — Working Group List

Updated: {updated_at}

## Members

| Name | Organization | Role | Email |
| --- | --- | --- | --- |
| {FOR m IN working_group}{$m.name} | {$m.organization} | {$m.role} | {$m.email}{END-FOR m} |

---

**Draft for Attorney Review — Not Legal Advice.** This template is general information provided by Nearly Binding. It is not legal advice and does not create an attorney-client relationship. Have a licensed attorney review it before you rely on it.

*Source: OpenAgreements, [original](https://github.com/open-agreements/open-agreements/tree/main/templates/openagreements-cc0-1.0/openagreements-working-group-list), retrieved 2026-11-14, via the [goHeather open contract library](https://github.com/goheather/contract-templates). License: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). OpenAgreements Working Group List. Licensed under CC0 1.0. Earlier changes noted by goHeather: Text taken verbatim from template.md in the OpenAgreements repository (https://github.com/open-agreements/open-agreements/tree/main/templates/openagreements-cc0-1.0/openagreements-working-group-list); OpenAgreements' own {field} and [[term]] markup is left exactly as published. goHeather added nothing and removed nothing; this Markdown file is the publisher's file. The publisher's file opens with its own metadata block and uses docx-templates loop tags ({FOR ...}{END-FOR}), both reproduced as published. Modified by Nearly Binding: goHeather's metadata header removed and this footer added; the template text is otherwise unchanged. Links to other files in the original may not work here.*
