import { AREAS, areaLabel, typeLabel } from "./config";

/** What the catalog page needs to list and filter a template (safe to send to the browser). */
export type TemplateSummary = {
  slug: string;
  name: string;
  description: string;
  area: string;
  type: string;
  /** Two-letter state code for state-specific forms; null for templates usable in any state. */
  state: string | null;
  editable: boolean;
  source: string;
  /** Page of the interactive fill-in tool, if there is one. */
  creatorHref?: string;
};

export type CatalogFilters = { q: string; area: string; type: string; state: string };

export const NO_FILTERS: CatalogFilters = { q: "", area: "", type: "", state: "" };

/** The query-string keys the catalog page reads and writes. */
const KEYS = ["q", "area", "type", "state"] as const;

export function filtersFromParams(params: { get(key: string): string | null }): CatalogFilters {
  const out = { ...NO_FILTERS };
  for (const key of KEYS) out[key] = params.get(key)?.trim() ?? "";
  return out;
}

export function filtersToQuery(filters: CatalogFilters): string {
  const params = new URLSearchParams();
  for (const key of KEYS) if (filters[key].trim()) params.set(key, filters[key].trim());
  const query = params.toString();
  return query ? `?${query}` : "";
}

/**
 * Templates matching every filter. Search terms must all appear in the name,
 * description, area, type, or source. A state shows that state's own forms
 * plus the templates usable in any state.
 */
export function filterTemplates(templates: TemplateSummary[], filters: CatalogFilters): TemplateSummary[] {
  const terms = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
  return templates.filter((t) => {
    if (filters.area && t.area !== filters.area) return false;
    if (filters.type && t.type !== filters.type) return false;
    if (filters.state && t.state !== null && t.state !== filters.state) return false;
    if (!terms.length) return true;
    const haystack = [t.name, t.description, areaLabel(t.area), typeLabel(t.type), t.source].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

/** Groups templates by area in catalog order; within an area, tools first, then state forms, then by name. */
export function groupByArea(templates: TemplateSummary[]): { area: string; label: string; templates: TemplateSummary[] }[] {
  return AREAS.map((a) => ({
    area: a.id as string,
    label: a.label as string,
    templates: templates
      .filter((t) => t.area === a.id)
      .sort(
        (x, y) =>
          Number(!x.creatorHref) - Number(!y.creatorHref) ||
          Number(x.state === null) - Number(y.state === null) ||
          x.name.localeCompare(y.name),
      ),
  })).filter((g) => g.templates.length > 0);
}
