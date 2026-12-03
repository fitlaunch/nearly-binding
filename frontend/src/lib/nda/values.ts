import { stateName } from "@/config/states";

export type Party = { name: string; title: string; company: string; address: string };

/** Everything the user enters on the form. Never leaves the browser. */
export type NdaValues = {
  purpose: string;
  /** `YYYY-MM-DD`, as from `<input type="date">`. */
  effectiveDate: string;
  mndaTerm: "expires" | "untilTerminated";
  mndaTermYears: string;
  confidentiality: "years" | "perpetual";
  confidentialityYears: string;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  party1: Party;
  party2: Party;
};

export const DEFAULT_PURPOSE =
  "Evaluating whether to enter into a business relationship with the other party.";

const emptyParty: Party = { name: "", title: "", company: "", address: "" };

export function defaultValues(today: string): NdaValues {
  return {
    purpose: DEFAULT_PURPOSE,
    effectiveDate: today,
    mndaTerm: "expires",
    mndaTermYears: "1",
    confidentiality: "years",
    confidentialityYears: "1",
    governingLaw: "",
    jurisdiction: "",
    modifications: "",
    party1: { ...emptyParty },
    party2: { ...emptyParty },
  };
}

/** Today's local date as `YYYY-MM-DD`. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * `2026-12-03` → `December 3, 2026`, without time zone shifts. Returns ""
 * for anything that isn't a real date from 1900 to 2999 (e.g. `0026-12-03`
 * while the year is still being typed, or `2026-02-31`).
 */
export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return "";
  const [year, month, day] = match.slice(1).map(Number);
  if (year < 1900 || year > 2999) return "";
  const date = new Date(year, month - 1, day);
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return "";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function isWholeYears(value: string): boolean {
  return /^\d+$/.test(value.trim()) && Number(value) >= 1 && Number(value) <= 99;
}

/** Form field name (e.g. `party1.name`) → error message. Empty when valid. */
export type Errors = Record<string, string>;

export function validate(values: NdaValues): Errors {
  const errors: Errors = {};
  const required = (key: string, value: string, label: string) => {
    if (!value.trim()) errors[key] = `Enter ${label}.`;
  };

  required("purpose", values.purpose, "the purpose");
  if (!formatDate(values.effectiveDate)) errors.effectiveDate = "Enter the effective date.";
  if (values.mndaTerm === "expires" && !isWholeYears(values.mndaTermYears)) {
    errors.mndaTermYears = "Enter a whole number of years from 1 to 99.";
  }
  if (values.confidentiality === "years" && !isWholeYears(values.confidentialityYears)) {
    errors.confidentialityYears = "Enter a whole number of years from 1 to 99.";
  }
  if (!stateName(values.governingLaw)) errors.governingLaw = "Choose the state whose law governs.";
  required("jurisdiction", values.jurisdiction, "the city or county and state for the courts");
  for (const party of ["party1", "party2"] as const) {
    const n = party === "party1" ? 1 : 2;
    required(`${party}.name`, values[party].name, `Party ${n}'s name`);
    required(`${party}.address`, values[party].address, `Party ${n}'s notice address`);
  }
  return errors;
}

/** What a blank in the document shows: the user's answer, or a placeholder. */
export type FieldDisplay = { text: string; missing: boolean };

const PARTY_FIELD_LABELS: Record<keyof Party, string> = {
  name: "print name",
  title: "title",
  company: "company",
  address: "notice address",
};

export function fieldDisplay(key: string, values: NdaValues): FieldDisplay {
  const filled = (text: string, placeholder: string): FieldDisplay =>
    text.trim() ? { text: text.trim(), missing: false } : { text: `[${placeholder}]`, missing: true };
  const years = (chosen: boolean, value: string): FieldDisplay =>
    !chosen ? { text: "____ year(s)", missing: false } : filled(isWholeYears(value) ? `${Number(value)} year(s)` : "", "number of years");
  const check = (on: boolean): FieldDisplay => ({ text: on ? "[X]" : "[  ]", missing: false });

  switch (key) {
    case "purpose":
      return filled(values.purpose, "Purpose");
    case "effectiveDate":
      return filled(formatDate(values.effectiveDate), "Effective Date");
    case "mndaTermYears":
      return years(values.mndaTerm === "expires", values.mndaTermYears);
    case "confidentialityYears":
      return years(values.confidentiality === "years", values.confidentialityYears);
    case "governingLaw":
      return filled(stateName(values.governingLaw) ?? "", "Governing Law state");
    case "jurisdiction":
      return filled(values.jurisdiction, "city or county and state");
    case "modifications":
      return { text: values.modifications.trim() || "None.", missing: false };
    case "check:mndaTerm:expires":
      return check(values.mndaTerm === "expires");
    case "check:mndaTerm:untilTerminated":
      return check(values.mndaTerm === "untilTerminated");
    case "check:confidentiality:years":
      return check(values.confidentiality === "years");
    case "check:confidentiality:perpetual":
      return check(values.confidentiality === "perpetual");
  }

  const party = /^(party[12])\.(name|title|company|address)$/.exec(key);
  if (party) {
    const which = party[1] as "party1" | "party2";
    const field = party[2] as keyof Party;
    const text = values[which][field];
    // Title and company are optional (an individual may have neither).
    if (field === "title" || field === "company") return { text: text.trim(), missing: false };
    return filled(text, `Party ${which.slice(-1)} ${PARTY_FIELD_LABELS[field]}`);
  }

  throw new Error(`Unknown field: ${key}`);
}
