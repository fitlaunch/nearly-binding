import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GOVERNING_LAW_STATES } from "@/config/states";
import {
  findTemplate,
  loadCatalog,
  readTemplateMarkdown,
  renderTemplateHtml,
  toEntry,
  toSummary,
  type RawCatalogEntry,
} from "./catalog";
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

  it("strips other ways to run script or load content", () => {
    const html = renderTemplateHtml(
      [
        "<iframe src=\"https://evil.example\"></iframe>",
        "<style>body{display:none}</style>",
        "<a href=\"JaVaScRiPt:alert(1)\">x</a>",
        "<a href=\"data:text/html,<script>alert(1)</script>\">y</a>",
        "<p onclick=\"alert(1)\" style=\"color:red\">z</p>",
        "<svg onload=\"alert(1)\"></svg>",
        "<form action=\"https://evil.example\"><button>go</button></form>",
        "<object data=\"x\"></object><embed src=\"x\">",
      ].join("\n\n"),
    );
    expect(html).not.toMatch(/<iframe|<style|<svg|<form|<button|<object|<embed|onclick|onload|style=|javascript:|data:/i);
    expect(html).toContain("z");
  });

  it("keeps only disabled checkboxes from inputs", () => {
    expect(renderTemplateHtml("- [x] Done\n- [ ] Not done")).toMatch(/<input type="checkbox" disabled(="")? checked(="")? \/?>/);
    const html = renderTemplateHtml('Name: <input type="text" name="n" value="x">');
    expect(html).not.toMatch(/<input|type="text"/);
  });

  it("moves template headings down a level below the page's h1", () => {
    expect(renderTemplateHtml("# A\n\n###### F")).toMatch(/<h2>A<\/h2>[\s\S]*<h6>F<\/h6>/);
  });

  it("leaves mailto and relative links in the same tab", () => {
    const html = renderTemplateHtml("[mail](mailto:a@example.com) [rel](/templates)");
    expect(html).toContain('<a href="mailto:a@example.com">');
    expect(html).toContain('<a href="/templates">');
  });
});

describe("toEntry", () => {
  const base: RawCatalogEntry = {
    name: "Test",
    description: "A test template",
    filename: "templates/sub/test-template.md",
    area: "business",
    state: null,
    editable: true,
    license: "CC BY 4.0",
  };

  it("uses the file name as the page address", () => {
    expect(toEntry(base).slug).toBe("test-template");
  });

  it("names the source from source_name, then the GitHub org, then the statute", () => {
    expect(toEntry({ ...base, source_name: "goHeather", source_repo: "https://github.com/CommonPaper/x" }).source).toBe("goHeather");
    expect(toEntry({ ...base, source_repo: "https://github.com/CommonPaper/mutual-nda" }).source).toBe("Common Paper");
    expect(toEntry({ ...base, source_repo: "https://github.com/SomeOrg/repo" }).source).toBe("SomeOrg");
    expect(toEntry({ ...base, citation: "RCW 11.125.480" }).source).toBe("State statute (RCW 11.125.480)");
    expect(toEntry(base).source).toBe("Unknown source");
  });

  it("defaults the type to form for statutes and agreement otherwise", () => {
    expect(toEntry({ ...base, citation: "ORS 127.531" }).type).toBe("form");
    expect(toEntry(base).type).toBe("agreement");
    expect(toEntry({ ...base, type: "letter", citation: "ORS 127.531" }).type).toBe("letter");
  });

  it("links the source page, falling back to the repo", () => {
    expect(toEntry({ ...base, source_repo: "https://github.com/a/b" }).sourceUrl).toBe("https://github.com/a/b");
    expect(toEntry({ ...base, source_repo: "https://github.com/a/b", source_url: "https://a.example/b" }).sourceUrl).toBe(
      "https://a.example/b",
    );
  });

  it("turns null optional fields into undefined", () => {
    const entry = toEntry({ ...base, source_attribution: null, governing_law: null });
    expect(entry.attribution).toBeUndefined();
    expect(entry.governingLaw).toBeUndefined();
    expect(entry.creator).toBeUndefined();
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
