"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { GOVERNING_LAW_STATES, stateName } from "@/config/states";
import { AREAS, DOCUMENT_TYPES, typeLabel } from "@/lib/catalog/config";
import {
  filterTemplates,
  filtersFromParams,
  filtersToQuery,
  groupByArea,
  NO_FILTERS,
  type CatalogFilters,
  type TemplateSummary,
} from "@/lib/catalog/filter";

type Props = { templates: TemplateSummary[] };

/**
 * The catalog with its filters kept in the URL (e.g. `/templates?area=employment`),
 * so a filtered view can be bookmarked or shared.
 */
export function TemplateCatalogFromUrl({ templates }: Props) {
  const [filters, setFilters] = useUrlFilters();
  return <CatalogView templates={templates} filters={filters} onChange={setFilters} />;
}

/** The catalog without the URL: the full list, shown until the URL's filters are known. */
export function TemplateCatalog({ templates }: Props) {
  const [filters, setFilters] = useState(NO_FILTERS);
  return <CatalogView templates={templates} filters={filters} onChange={setFilters} />;
}

/**
 * Filters that live in this component and are copied into the URL as they
 * change. The URL only drives the filters when it changes from outside, such
 * as a link to `/templates?area=employment` or Back/Forward.
 *
 * The copy goes through `history.replaceState`, which Next.js turns into a new
 * `useSearchParams()` value, sometimes a keystroke or two late. Those echoes of
 * our own writes are skipped, so they can't remount the form or undo typing.
 */
function useUrlFilters(): [CatalogFilters, (next: CatalogFilters) => void] {
  const params = useSearchParams();
  const urlQuery = filtersToQuery(filtersFromParams(params));
  const [filters, setFilters] = useState(() => filtersFromParams(params));
  /** Queries written to the URL whose `useSearchParams()` echo hasn't arrived yet. */
  const pendingWrites = useRef<string[]>([]);

  useEffect(() => {
    const echo = pendingWrites.current.indexOf(urlQuery);
    if (echo >= 0) {
      pendingWrites.current.splice(0, echo + 1);
      return;
    }
    pendingWrites.current = [];
    setFilters((current) =>
      filtersToQuery(current) === urlQuery ? current : filtersFromParams(new URLSearchParams(urlQuery)),
    );
  }, [urlQuery]);

  const update = useCallback((next: CatalogFilters) => {
    setFilters(next);
    const query = filtersToQuery(next);
    if (query === window.location.search) return;
    pendingWrites.current.push(query);
    window.history.replaceState(null, "", `${window.location.pathname}${query}`);
  }, []);

  return [filters, update];
}

/** Search and filters over the template library. */
function CatalogView({ templates, filters, onChange }: Props & {
  filters: CatalogFilters;
  onChange: (next: CatalogFilters) => void;
}) {
  const results = filterTemplates(templates, filters);
  const groups = groupByArea(results);
  const filtered = filtersToQuery(filters) !== "";

  const set = (key: keyof CatalogFilters) => (value: string) => onChange({ ...filters, [key]: value });

  return (
    <div className="catalog">
      <form className="catalog-filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="filter search">
          <span>Search</span>
          <input
            type="search"
            name="q"
            value={filters.q}
            placeholder="e.g. offer letter, lease, NDA"
            onChange={(e) => set("q")(e.target.value)}
          />
        </label>
        <Select label="Area" value={filters.area} onChange={set("area")} all="All areas"
          options={AREAS.map((a) => ({ value: a.id, label: a.label }))} />
        <Select label="Type" value={filters.type} onChange={set("type")} all="All types"
          options={DOCUMENT_TYPES.map((t) => ({ value: t.id, label: t.label }))} />
        <Select label="State" value={filters.state} onChange={set("state")} all="Any state"
          options={GOVERNING_LAW_STATES.map((s) => ({ value: s.code, label: s.name }))} />
        {filtered && (
          <button type="button" className="clear" onClick={() => onChange(NO_FILTERS)}>
            Clear filters
          </button>
        )}
      </form>

      <p className="result-count" aria-live="polite">
        {results.length === templates.length
          ? `${templates.length} templates`
          : `${results.length} of ${templates.length} templates match`}
        {filters.state && ` (${stateName(filters.state)} forms plus templates for any state)`}
      </p>

      {groups.length === 0 && (
        <p className="empty">
          No templates match. Try fewer words, or{" "}
          <button type="button" className="link-button" onClick={() => onChange(NO_FILTERS)}>
            clear the filters
          </button>
          .
        </p>
      )}

      {groups.map((group) => (
        <section key={group.area} className="catalog-group" aria-labelledby={`area-${group.area}`}>
          <h2 id={`area-${group.area}`}>
            {group.label} <span className="count">{group.templates.length}</span>
          </h2>
          <ul className="template-list">
            {group.templates.map((t) => (
              <li key={t.slug}>
                <Link href={`/templates/${t.slug}`} className="template-name">
                  {t.name}
                </Link>
                <p>{t.description}</p>
                <Badges template={t} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Badges({ template: t }: { template: TemplateSummary }) {
  return (
    <p className="badges">
      {t.creatorHref && <span className="badge tool">Fill-in form</span>}
      <span className="badge">{typeLabel(t.type)}</span>
      {t.state && <span className="badge state">{stateName(t.state) ?? t.state} form</span>}
      {!t.editable && <span className="badge locked">Use as published</span>}
      <span className="badge source">{t.source}</span>
    </p>
  );
}

function Select({ label, value, onChange, all, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  all: string;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="filter">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
