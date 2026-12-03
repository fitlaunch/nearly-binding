/**
 * How the catalog presents `catalog.json`: labels for its areas and document
 * types, and which templates have an interactive fill-in tool.
 */

/** Areas in the order the catalog shows them. Every `area` in catalog.json needs an entry (tests check). */
export const AREAS = [
  { id: "confidentiality", label: "Confidentiality & NDAs", blurb: "Keep shared business information private." },
  { id: "employment", label: "Employment & HR", blurb: "Offer letters, employee agreements, and workplace policies." },
  { id: "contractors", label: "Contractors & advisors", blurb: "Bring in outside help on clear terms." },
  { id: "corporate", label: "Corporate & governance", blurb: "Company formation, board and stockholder consents, and records." },
  { id: "business-partnerships", label: "Partnerships & collaborations", blurb: "Partnerships, resellers, and research collaborations." },
  { id: "professional-services", label: "Professional services", blurb: "Engagements for services delivered to a customer." },
  { id: "technology-and-software", label: "Technology & software", blurb: "Cloud services, software licenses, and SLAs." },
  { id: "data-privacy", label: "Data & privacy", blurb: "Data processing and health information agreements." },
  { id: "intellectual-property", label: "Intellectual property", blurb: "Licenses, assignments, and IP policies." },
  { id: "real-estate", label: "Real estate", blurb: "Leases and property documents." },
  { id: "estate-planning", label: "Estate planning & health care", blurb: "State statutory forms such as health care directives and powers of attorney." },
] as const;

export type AreaId = (typeof AREAS)[number]["id"];

export function areaLabel(id: string): string {
  return AREAS.find((a) => a.id === id)?.label ?? id;
}

/** Document types. Entries without a `type` are agreements, or forms when they cite a statute. */
export const DOCUMENT_TYPES = [
  { id: "agreement", label: "Agreement" },
  { id: "form", label: "Form" },
  { id: "policy", label: "Policy" },
  { id: "resolution", label: "Resolution or consent" },
  { id: "letter", label: "Letter" },
  { id: "notice", label: "Notice" },
  { id: "checklist", label: "Checklist" },
  { id: "schedule", label: "Schedule" },
] as const;

export function typeLabel(id: string): string {
  return DOCUMENT_TYPES.find((t) => t.id === id)?.label ?? id;
}

/** Templates (by catalog.json `filename`) that have an interactive fill-in tool, and its page. */
export const CREATORS: Record<string, { href: string; label: string }> = {
  "templates/confidentiality/mutual-nda-cover-page.md": { href: "/mutual-nda", label: "Create a Mutual NDA" },
  "templates/confidentiality/mutual-nda-standard-terms.md": { href: "/mutual-nda", label: "Create a Mutual NDA" },
};
