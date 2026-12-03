"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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

/** The catalog with its filters read from the URL (e.g. `/templates?area=employment`). */
export function TemplateCatalogFromUrl({ templates }: Props) {
  const params = useSearchParams();
  const initial = filtersFromParams(params);
  return <TemplateCatalog key={filtersToQuery(initial)} templates={templates} initial={initial} />;
}

/**
 * Search and filters over the template library. The filters are mirrored into
 * the URL so a filtered view can be bookmarked or shared.
 */
export function TemplateCatalog({ templates, initial = NO_FILTERS }: Props & { initial?: CatalogFilters }) {
  const [filters, setFilters] = useState(initial);
  const results = filterTemplates(templates, filters);
  const groups = groupByArea(results);
  const filtered = filtersToQuery(filters) !== "";

  useEffect(() => {
    const url = `${window.location.pathname}${filtersToQuery(filters)}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
  }, [filters]);

  const set = (key: keyof CatalogFilters) => (value: string) => setFilters((f) => ({ ...f, [key]: value }));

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
          <button type="button" className="clear" onClick={() => setFilters(NO_FILTERS)}>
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
          <button type="button" className="link-button" onClick={() => setFilters(NO_FILTERS)}>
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
