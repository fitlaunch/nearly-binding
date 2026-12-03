import { describe, expect, it } from "vitest";
import { GOVERNING_LAW_STATES, stateName } from "./states";

describe("states", () => {
  it("names each supported state by its code", () => {
    expect(stateName("WA")).toBe("Washington");
    expect(stateName("CA")).toBe("California");
  });

  it("returns undefined for unknown, empty, or lowercase codes", () => {
    expect(stateName("TX")).toBeUndefined();
    expect(stateName("")).toBeUndefined();
    expect(stateName("wa")).toBeUndefined();
  });

  it("has unique two-letter codes", () => {
    const codes = GOVERNING_LAW_STATES.map((s) => s.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(code).toMatch(/^[A-Z]{2}$/);
  });
});
