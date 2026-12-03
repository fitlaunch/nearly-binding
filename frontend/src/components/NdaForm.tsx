"use client";

import type { ReactNode } from "react";
import { GOVERNING_LAW_STATES } from "@/config/states";
import type { Errors, NdaValues, Party } from "@/lib/nda/values";

type Props = {
  values: NdaValues;
  /** Errors to show; empty until the user tries to print or download. */
  errors: Errors;
  onChange: (values: NdaValues) => void;
};

export function NdaForm({ values, errors, onChange }: Props) {
  const set = <K extends keyof NdaValues>(key: K, value: NdaValues[K]) =>
    onChange({ ...values, [key]: value });
  const setParty = (which: "party1" | "party2", key: keyof Party, value: string) =>
    onChange({ ...values, [which]: { ...values[which], [key]: value } });

  return (
    <form className="nda-form" onSubmit={(e) => e.preventDefault()} noValidate>
      <fieldset>
        <legend>Agreement</legend>

        <Field id="purpose" label="Purpose" hint="How Confidential Information may be used" error={errors.purpose} required>
          <textarea id="purpose" rows={3} value={values.purpose} onChange={(e) => set("purpose", e.target.value)} />
        </Field>

        <Field id="effectiveDate" label="Effective Date" error={errors.effectiveDate} required>
          <input id="effectiveDate" type="date" value={values.effectiveDate} onChange={(e) => set("effectiveDate", e.target.value)} />
        </Field>

        <div className="form-field" role="radiogroup" aria-labelledby="mndaTerm-label">
          <span id="mndaTerm-label" className="label">MNDA Term <span className="req">*</span></span>
          <span className="hint">The length of this MNDA</span>
          <label className="choice">
            <input type="radio" name="mndaTerm" checked={values.mndaTerm === "expires"} onChange={() => set("mndaTerm", "expires")} />
            Expires after
            <YearsInput id="mndaTermYears" value={values.mndaTermYears} disabled={values.mndaTerm !== "expires"} onChange={(v) => set("mndaTermYears", v)} />
            year(s)
          </label>
          <label className="choice">
            <input type="radio" name="mndaTerm" checked={values.mndaTerm === "untilTerminated"} onChange={() => set("mndaTerm", "untilTerminated")} />
            Continues until terminated
          </label>
          <ErrorText id="mndaTermYears" error={errors.mndaTermYears} />
        </div>

        <div className="form-field" role="radiogroup" aria-labelledby="confidentiality-label">
          <span id="confidentiality-label" className="label">Term of Confidentiality <span className="req">*</span></span>
          <span className="hint">
            How long Confidential Information is protected. With a set number of years, trade secrets stay
            protected for as long as they remain trade secrets.
          </span>
          <label className="choice">
            <input type="radio" name="confidentiality" checked={values.confidentiality === "years"} onChange={() => set("confidentiality", "years")} />
            For
            <YearsInput id="confidentialityYears" value={values.confidentialityYears} disabled={values.confidentiality !== "years"} onChange={(v) => set("confidentialityYears", v)} />
            year(s)
          </label>
          <label className="choice">
            <input type="radio" name="confidentiality" checked={values.confidentiality === "perpetual"} onChange={() => set("confidentiality", "perpetual")} />
            In perpetuity
          </label>
          <ErrorText id="confidentialityYears" error={errors.confidentialityYears} />
        </div>

        <Field id="governingLaw" label="Governing Law" hint="The state whose law governs this MNDA" error={errors.governingLaw} required>
          <select id="governingLaw" value={values.governingLaw} onChange={(e) => set("governingLaw", e.target.value)}>
            <option value="">Choose a state…</option>
            {GOVERNING_LAW_STATES.map((s) => (
              <option key={s.code} value={s.code}>{s.name}</option>
            ))}
          </select>
        </Field>

        <Field id="jurisdiction" label="Jurisdiction" hint="City or county and state for the courts, e.g. “courts located in King County, WA”" error={errors.jurisdiction} required>
          <input id="jurisdiction" type="text" value={values.jurisdiction} onChange={(e) => set("jurisdiction", e.target.value)} />
        </Field>

        <Field id="modifications" label="MNDA Modifications" hint="Optional. Any changes to the Standard Terms; these control over the Standard Terms." error={errors.modifications}>
          <textarea id="modifications" rows={3} value={values.modifications} onChange={(e) => set("modifications", e.target.value)} />
        </Field>
      </fieldset>

      {(["party1", "party2"] as const).map((which, i) => (
        <fieldset key={which}>
          <legend>Party {i + 1}</legend>
          <Field id={`${which}.name`} label="Print Name" error={errors[`${which}.name`]} required>
            <input id={`${which}.name`} type="text" autoComplete="off" value={values[which].name} onChange={(e) => setParty(which, "name", e.target.value)} />
          </Field>
          <Field id={`${which}.title`} label="Title" hint="Optional" error={errors[`${which}.title`]}>
            <input id={`${which}.title`} type="text" autoComplete="off" value={values[which].title} onChange={(e) => setParty(which, "title", e.target.value)} />
          </Field>
          <Field id={`${which}.company`} label="Company" hint="Optional; leave blank for an individual" error={errors[`${which}.company`]}>
            <input id={`${which}.company`} type="text" autoComplete="off" value={values[which].company} onChange={(e) => setParty(which, "company", e.target.value)} />
          </Field>
          <Field id={`${which}.address`} label="Notice Address" hint="Email or postal address" error={errors[`${which}.address`]} required>
            <textarea id={`${which}.address`} rows={2} autoComplete="off" value={values[which].address} onChange={(e) => setParty(which, "address", e.target.value)} />
          </Field>
        </fieldset>
      ))}
      <p className="form-note">Signature and date lines stay blank for signing after you print or download.</p>
    </form>
  );
}

function Field(props: { id: string; label: string; hint?: string; error?: string; required?: boolean; children: ReactNode }) {
  return (
    <div className={props.error ? "form-field has-error" : "form-field"}>
      <label htmlFor={props.id} className="label">
        {props.label} {props.required && <span className="req">*</span>}
      </label>
      {props.hint && <span className="hint">{props.hint}</span>}
      {props.children}
      <ErrorText id={props.id} error={props.error} />
    </div>
  );
}

function ErrorText({ id, error }: { id: string; error?: string }) {
  return error ? <span className="error" id={`${id}-error`} role="alert">{error}</span> : null;
}

function YearsInput(props: { id: string; value: string; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <input
      id={props.id}
      className="years"
      type="number"
      min={1}
      max={99}
      step={1}
      inputMode="numeric"
      aria-label="Number of years"
      value={props.value}
      disabled={props.disabled}
      onChange={(e) => props.onChange(e.target.value)}
    />
  );
}
