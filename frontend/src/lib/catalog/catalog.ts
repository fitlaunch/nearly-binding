import { readFileSync } from "node:fs";
import path from "node:path";
import { Marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { CREATORS } from "./config";
import type { TemplateSummary } from "./filter";

/**
 * The template library, read from the repo's catalog.json and templates/ at
 * build time. Nothing here changes those files.
 */
const REPO_ROOT = path.join(process.cwd(), "..");

/** One catalog.json entry, as written by the import scripts. Fields vary by source. */
export type RawCatalogEntry = {
  name: string;
  description: string;
  filename: string;
  area: string;
  state: string | null;
  editable: boolean;
  license: string;
  license_url?: string;
  type?: string;
  governing_law?: string | null;
  source_repo?: string;
  source_name?: string;
  source_url?: string;
  source_attribution?: string | null;
  citation?: string;
  signing_requirements?: string;
  notes?: string;
  via?: { name: string; repo: string };
};

export type CatalogEntry = TemplateSummary & {
  filename: string;
  license: string;
  licenseUrl?: string;
  sourceUrl?: string;
  attribution?: string;
  /** Where the text was collected from when it isn't the publisher (e.g. goHeather's library). */
  via?: { name: string; url: string };
  governingLaw?: string;
  citation?: string;
  signingRequirements?: string;
  creator?: { href: string; label: string };
};

/** Publisher names for templates imported straight from a GitHub organization. */
const GITHUB_PUBLISHERS: Record<string, string> = { CommonPaper: "Common Paper", Bonterms: "Bonterms" };

export function toEntry(raw: RawCatalogEntry): CatalogEntry {
  const slug = path.posix.basename(raw.filename, ".md");
  const org = raw.source_repo?.match(/github\.com\/([^/]+)/)?.[1];
  const source =
    raw.source_name ??
    (org ? GITHUB_PUBLISHERS[org] ?? org : undefined) ??
    (raw.citation ? `State statute (${raw.citation})` : "Unknown source");
  const creator = CREATORS[raw.filename];
  return {
    slug,
    name: raw.name,
    description: raw.description,
    area: raw.area,
    type: raw.type ?? (raw.citation ? "form" : "agreement"),
    state: raw.state,
    editable: raw.editable,
    source,
    creatorHref: creator?.href,
    creator,
    filename: raw.filename,
    license: raw.license,
    licenseUrl: raw.license_url,
    sourceUrl: raw.source_url ?? raw.source_repo,
    attribution: raw.source_attribution ?? undefined,
    via: raw.via ? { name: raw.via.name, url: raw.via.repo } : undefined,
    governingLaw: raw.governing_law ?? undefined,
    citation: raw.citation,
    signingRequirements: raw.signing_requirements,
  };
}

let cached: CatalogEntry[] | undefined;

/** Every template in catalog.json. Throws if two templates would share a page address. */
export function loadCatalog(): CatalogEntry[] {
  if (cached) return cached;
  const file = JSON.parse(readFileSync(path.join(REPO_ROOT, "catalog.json"), "utf8")) as {
    templates: RawCatalogEntry[];
  };
  const entries = file.templates.map(toEntry);
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.slug)) throw new Error(`Two catalog templates share the page address "${entry.slug}".`);
    seen.add(entry.slug);
  }
  cached = entries;
  return entries;
}

export function findTemplate(slug: string): CatalogEntry | undefined {
  return loadCatalog().find((t) => t.slug === slug);
}

/** The fields the catalog page needs, without the rest, to keep the page small. */
export function toSummary(entry: CatalogEntry): TemplateSummary {
  const { slug, name, description, area, type, state, editable, source, creatorHref } = entry;
  return { slug, name, description, area, type, state, editable, source, creatorHref };
}

export function readTemplateMarkdown(entry: Pick<CatalogEntry, "filename">): string {
  return readFileSync(path.join(REPO_ROOT, entry.filename), "utf8");
}

const marked = new Marked({ gfm: true });

/** The page already has an h1 (the template's name), so the template's headings move down a level. */
const shiftHeading = (level: number) => () => ({ tagName: `h${Math.min(level + 1, 6)}`, attribs: {} });

/**
 * The template rendered as HTML for reading. The Markdown is third-party, so
 * only formatting tags survive: no scripts, styles, images, or event handlers.
 */
export function renderTemplateHtml(markdown: string): string {
  const html = marked.parse(markdown, { async: false });
  return sanitizeHtml(html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "label", "input"],
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
      span: ["class"],
      td: ["colspan", "rowspan", "align"],
      th: ["colspan", "rowspan", "align"],
      ol: ["start"],
      input: ["type", "checked", "disabled"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      h1: shiftHeading(1),
      h2: shiftHeading(2),
      h3: shiftHeading(3),
      h4: shiftHeading(4),
      h5: shiftHeading(5),
      a: (tagName, attribs) =>
        /^https?:/i.test(attribs.href ?? "")
          ? { tagName, attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer" } }
          : { tagName, attribs },
      // Only disabled checkboxes (GFM task lists) are kept.
      input: (tagName, attribs) =>
        attribs.type === "checkbox"
          ? { tagName, attribs: { type: "checkbox", disabled: "", ...(attribs.checked !== undefined ? { checked: "" } : {}) } }
          : { tagName: "span", attribs: {} },
    },
  });
}
