// @vitest-environment jsdom
import { act, createElement, useSyncExternalStore, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TemplateSummary } from "@/lib/catalog/filter";

/**
 * Stands in for Next.js: like the App Router, a `history.replaceState` call
 * produces a new `useSearchParams()` value. `echoDelay` makes that echo arrive
 * late, as it can in the browser while the user keeps typing.
 */
const router = vi.hoisted(() => {
  let params = new URLSearchParams();
  const listeners = new Set<() => void>();
  return {
    echoDelay: 0,
    get params() {
      return params;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Points `useSearchParams()` at the current URL. */
    sync() {
      params = new URLSearchParams(window.location.search);
      listeners.forEach((listener) => listener());
    },
  };
});

vi.mock("next/navigation", () => ({
  useSearchParams: () => useSyncExternalStore(router.subscribe, () => router.params),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => createElement("a", { href, ...rest }, children),
}));

const { TemplateCatalogFromUrl } = await import("./TemplateCatalog");

const templates: TemplateSummary[] = [
  { slug: "lease", name: "Residential Lease", description: "Rent a home", area: "real-estate", type: "agreement", state: null, editable: true, source: "Test" },
  { slug: "offer", name: "Offer Letter", description: "Hire someone", area: "employment", type: "letter", state: null, editable: true, source: "Test" },
  { slug: "nda", name: "Mutual NDA", description: "Keep secrets", area: "confidentiality", type: "agreement", state: null, editable: true, source: "Test" },
];

let container: HTMLDivElement;
let root: Root;
const originalReplaceState = window.history.replaceState.bind(window.history);

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  router.echoDelay = 0;
  vi.spyOn(window.history, "replaceState").mockImplementation((data, unused, url) => {
    originalReplaceState(data, unused, url);
    if (router.echoDelay) setTimeout(() => router.sync(), router.echoDelay);
    else router.sync();
  });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  originalReplaceState(null, "", "/templates");
  router.sync();
});

function open(url: string) {
  originalReplaceState(null, "", url);
  router.sync();
  act(() => root.render(createElement(TemplateCatalogFromUrl, { templates })));
}

const searchBox = () => container.querySelector<HTMLInputElement>('input[name="q"]')!;
const areaSelect = () => container.querySelector<HTMLSelectElement>("select")!;
const resultCount = () => container.querySelector(".result-count")!.textContent;

/** Sets a form control's value the way a keystroke does, so React's onChange fires. */
function setValue(element: HTMLInputElement | HTMLSelectElement, value: string) {
  const proto = element instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLSelectElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(element, value);
  element.dispatchEvent(new Event(element instanceof HTMLInputElement ? "input" : "change", { bubbles: true }));
}

function type(text: string) {
  for (const char of text) act(() => setValue(searchBox(), searchBox().value + char));
}

describe("TemplateCatalogFromUrl", () => {
  it("keeps the same search box, and focus, while typing", () => {
    open("/templates");
    const box = searchBox();
    box.focus();
    type("lease");
    expect(searchBox()).toBe(box);
    expect(document.activeElement).toBe(box);
    expect(box.value).toBe("lease");
    expect(window.location.search).toBe("?q=lease");
    expect(resultCount()).toBe("1 of 3 templates match");
  });

  it("keeps every character when the URL catches up late", async () => {
    open("/templates");
    router.echoDelay = 5;
    type("offer");
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(searchBox().value).toBe("offer");
    expect(window.location.search).toBe("?q=offer");
  });

  it("starts from the filters in the URL", () => {
    open("/templates?q=nda&area=confidentiality");
    expect(searchBox().value).toBe("nda");
    expect(areaSelect().value).toBe("confidentiality");
    expect(resultCount()).toBe("1 of 3 templates match");
  });

  it("follows the URL when it changes from outside, such as a link", () => {
    open("/templates?q=lease");
    act(() => {
      originalReplaceState(null, "", "/templates?area=employment");
      router.sync();
    });
    expect(searchBox().value).toBe("");
    expect(areaSelect().value).toBe("employment");
    expect(resultCount()).toBe("1 of 3 templates match");
  });

  it("writes select changes and Clear filters to the URL", () => {
    open("/templates");
    act(() => setValue(areaSelect(), "employment"));
    expect(window.location.search).toBe("?area=employment");
    act(() => container.querySelector<HTMLButtonElement>("button.clear")!.click());
    expect(window.location.search).toBe("");
    expect(resultCount()).toBe("3 templates");
  });
});
