import { describe, expect, it } from "vitest";
import { defaultValues, formatDate, todayIso, validate, type NdaValues } from "./values";

/** A form with every required answer filled in. */
function complete(overrides: Partial<NdaValues> = {}): NdaValues {
  return {
    ...defaultValues("2026-12-03"),
    governingLaw: "WA",
    jurisdiction: "King County, Washington",
    party1: { name: "Ada Lovelace", title: "", company: "", address: "1 Main St, Seattle, WA" },
    party2: { name: "Acme LLC", title: "CEO", company: "Acme LLC", address: "2 Oak Ave, Portland, OR" },
    ...overrides,
  };
}

describe("validate", () => {
  it("accepts a complete form, with optional title and company left blank", () => {
    expect(validate(complete())).toEqual({});
  });

  it("flags every required answer on an untouched form", () => {
    expect(Object.keys(validate(defaultValues("2026-12-03"))).sort()).toEqual([
      "governingLaw",
      "jurisdiction",
      "party1.address",
      "party1.name",
      "party2.address",
      "party2.name",
    ]);
  });

  it("treats whitespace-only answers as missing", () => {
    const errors = validate(complete({ purpose: "   ", jurisdiction: "\n\t" }));
    expect(Object.keys(errors).sort()).toEqual(["jurisdiction", "purpose"]);
  });

  it("only accepts governing-law states from the state list", () => {
    expect(validate(complete({ governingLaw: "TX" }))).toHaveProperty("governingLaw");
    expect(validate(complete({ governingLaw: "wa" }))).toHaveProperty("governingLaw");
    for (const code of ["CA", "ID", "OR", "WA"]) expect(validate(complete({ governingLaw: code }))).toEqual({});
  });

  it("requires a real effective date", () => {
    expect(validate(complete({ effectiveDate: "" }))).toHaveProperty("effectiveDate");
    expect(validate(complete({ effectiveDate: "2026-02-30" }))).toHaveProperty("effectiveDate");
  });

  it("requires whole years from 1 to 99, but only for the option chosen", () => {
    for (const bad of ["0", "100", "1.5", "-1", "abc", ""]) {
      expect(validate(complete({ mndaTermYears: bad })), bad).toHaveProperty("mndaTermYears");
      expect(validate(complete({ confidentialityYears: bad })), bad).toHaveProperty("confidentialityYears");
    }
    expect(validate(complete({ mndaTermYears: "99", confidentialityYears: " 5 " }))).toEqual({});
    expect(validate(complete({ mndaTerm: "untilTerminated", mndaTermYears: "" }))).toEqual({});
    expect(validate(complete({ confidentiality: "perpetual", confidentialityYears: "" }))).toEqual({});
  });
});

describe("todayIso", () => {
  it("formats the local date with zero padding", () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(todayIso(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });

  it("round-trips through formatDate", () => {
    expect(formatDate(todayIso(new Date(2028, 1, 29)))).toBe("February 29, 2028");
  });
});

describe("formatDate", () => {
  it("handles leap years", () => {
    expect(formatDate("2024-02-29")).toBe("February 29, 2024");
    expect(formatDate("2026-02-29")).toBe("");
    expect(formatDate("2100-02-29")).toBe("");
    expect(formatDate("2000-02-29")).toBe("February 29, 2000");
  });

  it("accepts years 1900 through 2999 only", () => {
    expect(formatDate("1900-01-01")).toBe("January 1, 1900");
    expect(formatDate("2999-12-31")).toBe("December 31, 2999");
    expect(formatDate("1899-12-31")).toBe("");
    expect(formatDate("3000-01-01")).toBe("");
  });

  it("rejects malformed input", () => {
    for (const bad of ["2026-1-5", "2026/01/05", "20260105", " 2026-01-05", "2026-13-01", "2026-00-10"]) {
      expect(formatDate(bad), bad).toBe("");
    }
  });
});
