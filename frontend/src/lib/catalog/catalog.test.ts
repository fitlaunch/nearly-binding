import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GOVERNING_LAW_STATES } from "@/config/states";
import { findTemplate, loadCatalog, readTemplateMarkdown, renderTemplateHtml, toSummary } from "./catalog";
import { AREAS, DOCUMENT_TYPES } from "./config";
import { filterTemplates, filtersFromParams, filtersToQuery, groupByArea, NO_FILTERS } from "./filter";

const catalog = loadCatalog();

describe("catalog.json", () => {
  it("has templates, each with a file that exists", () => {
    expect(catalog.length).toBeGreaterThan(100);
    for (const entry of catalog) {
      expect(existsSync(path.join(process.cwd(), "..", entry.filename)), entry.filename).toBe(true);
    }
  });

  it("gives every template a known area, type, and state", () => {
    const areas = new Set<string>(AREAS.map((a) => a.id));
    const types = new Set<string>(DOCUMENT_TYPES.map((t) => t.id));
    const states = new Set<string>(GOVERNING_LAW_STATES.map((s) => s.code));
    for (const entry of catalog) {
      expect(areas.has(entry.area), `${entry.slug}: area ${entry.area}`).toBe(true);
      expect(types.has(entry.type), `${entry.slug}: type ${entry.type}`).toBe(true);
      if (entry.state !== null) expect(states.has(entry.state), `${entry.slug}: state ${entry.state}`).toBe(true);
      expect(entry.source).not.toBe("Unknown source");
    }
  });

  it("links the Mutual NDA to its creator", () => {
    expect(findTemplate("mutual-nda-cover-page")?.creatorHref).toBe("/mutual-nda");
    expect(findTemplate("mutual-nda-standard-terms")?.creatorHref).toBe("/mutual-nda");
  });

  it("names publishers for Common Paper, Bonterms, and statutory forms", () => {
    expect(findTemplate("mutual-nda-cover-page")?.source).toBe("Common Paper");
    expect(findTemplate("bonterms-mutual-nda")?.source).toBe("Bonterms");
    expect(findTemplate("wa-health-care-directive")?.source).toBe("State statute (RCW 70.122.030)");
    expect(findTemplate("wa-health-care-directive")?.type).toBe("form");
  });
});

describe("renderTemplateHtml", () => {
  it("renders every template", () => {
    for (const entry of catalog) {
      const html = renderTemplateHtml(readTemplateMarkdown(entry));
      expect(html.length, entry.slug).toBeGreaterThan(100);
    }
  });

  it("keeps formatting and Common Paper term references but strips anything active", () => {
    const html = renderTemplateHtml(
      '# Title\n\nSee <span class="coverpage_link">Purpose</span>. <script>alert(1)</script>' +
        '<img src=x onerror="alert(1)"> [link](https://example.com) [bad](javascript:alert(1))',
    );
    expect(html).toContain("<h2>Title</h2>");
    expect(html).toContain('<span class="coverpage_link">Purpose</span>');
    expect(html).toContain('href="https://example.com" target="_blank" rel="noopener noreferrer"');
    expect(html).not.toMatch(/<script|<img|onerror|javascript:/);
  });
});

describe("filterTemplates", () => {
  const summaries = catalog.map(toSummary);

  it("returns everything with no filters", () => {
    expect(filterTemplates(summaries, NO_FILTERS)).toHaveLength(summaries.length);
  });

  it("matches every search term, ignoring case", () => {
    const results = filterTemplates(summaries, { ...NO_FILTERS, q: "MUTUAL nda" });
    expect(results.map((t) => t.slug)).toEqual(
      expect.arrayContaining(["mutual-nda-cover-page", "mutual-nda-standard-terms", "bonterms-mutual-nda"]),
    );
    expect(results.every((t) => /mutual/i.test(t.name + t.description))).toBe(true);
  });

  it("filters by area and type", () => {
    const results = filterTemplates(summaries, { ...NO_FILTERS, area: "employment", type: "policy" });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((t) => t.area === "employment" && t.type === "policy")).toBe(true);
  });

  it("shows a state's own forms plus templates for any state", () => {
    const results = filterTemplates(summaries, { ...NO_FILTERS, state: "WA" });
    expect(results.some((t) => t.state === "WA")).toBe(true);
    expect(results.some((t) => t.state === null)).toBe(true);
    expect(results.some((t) => t.state === "OR")).toBe(false);
  });

  it("groups by area with fill-in tools first", () => {
    const groups = groupByArea(summaries);
    expect(groups[0].area).toBe("confidentiality");
    expect(groups[0].templates[0].creatorHref).toBe("/mutual-nda");
    expect(groups.reduce((n, g) => n + g.templates.length, 0)).toBe(summaries.length);
  });

  it("round-trips filters through the query string", () => {
    const filters = { q: "offer letter", area: "employment", type: "", state: "CA" };
    const query = filtersToQuery(filters);
    expect(query).toBe("?q=offer+letter&area=employment&state=CA");
    expect(filtersFromParams(new URLSearchParams(query))).toEqual(filters);
    expect(filtersToQuery(NO_FILTERS)).toBe("");
  });
});
