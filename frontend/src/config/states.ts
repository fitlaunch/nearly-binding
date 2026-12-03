/**
 * States offered for Governing Law.
 *
 * This is the only place the list lives: add a state here and the form,
 * validation, and filled-in document all pick it up with no other changes.
 * The plan is to cover all 50 US states.
 */
export const GOVERNING_LAW_STATES = [
  { code: "CA", name: "California" },
  { code: "ID", name: "Idaho" },
  { code: "OR", name: "Oregon" },
  { code: "WA", name: "Washington" },
] as const;

export function stateName(code: string): string | undefined {
  return GOVERNING_LAW_STATES.find((s) => s.code === code)?.name;
}
