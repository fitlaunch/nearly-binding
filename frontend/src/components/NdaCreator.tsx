"use client";

import { io } from "next/cache";
import { use, useRef, useState } from "react";
import { DocumentPartView } from "@/components/DocumentPartView";
import { NdaForm } from "@/components/NdaForm";
import { domToBlocks } from "@/lib/document/dom";
import type { NdaTemplate } from "@/lib/nda/template";
import { defaultValues, fieldDisplay, todayIso, validate, type NdaValues } from "@/lib/nda/values";

const TITLE = "Mutual Non-Disclosure Agreement";
const RESET_WARNING =
  "Changing the form will reset the text edits you made to the document. Continue?";

/**
 * The Mutual NDA creator. Everything the user types stays in this component's
 * state: nothing is sent to a server or saved in the browser.
 */
export function NdaCreator({ template }: { template: NdaTemplate }) {
  // The default Effective Date is today in the user's time zone. With Cache
  // Components on, `io()` keeps this component out of the build-time static
  // shell, so the date is read when the page opens, not when it was built.
  use(io());
  const [values, setValues] = useState<NdaValues>(() => defaultValues(todayIso()));
  const [showErrors, setShowErrors] = useState(false);
  const [editing, setEditing] = useState(false);
  const [edited, setEdited] = useState(false);
  // Bumped to discard text edits: React then re-renders the document fresh.
  const [documentKey, setDocumentKey] = useState(0);
  const [status, setStatus] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const documentRef = useRef<HTMLElement>(null);

  const errors = validate(values);
  const errorCount = Object.keys(errors).length;
  const resolve = (key: string) => fieldDisplay(key, values);
  const markEdited = () => setEdited(true);

  function resetEdits() {
    setDocumentKey((k) => k + 1);
    setEdited(false);
  }

  function changeValues(next: NdaValues) {
    if (edited) {
      if (!window.confirm(RESET_WARNING)) return;
      resetEdits();
    }
    setValues(next);
  }

  /** Shows the form's errors and returns false if anything required is missing. */
  function checkReady(): boolean {
    setShowErrors(true);
    setStatus(null);
    if (errorCount === 0) return true;
    // Each form control's id matches its error key.
    document.getElementById(Object.keys(errors)[0])?.focus();
    return false;
  }

  function print() {
    if (checkReady()) window.print();
  }

  async function download() {
    if (!checkReady() || !documentRef.current) return;
    setStatus({ kind: "info", text: "Preparing your PDF…" });
    try {
      // Loaded on demand: the PDF library is large and most visits never need it.
      const { downloadPdf } = await import("@/lib/document/pdf");
      await downloadPdf(domToBlocks(documentRef.current), TITLE, `mutual-nda-${values.effectiveDate}.pdf`);
      setStatus(null);
    } catch (err) {
      console.error(err);
      setStatus({ kind: "error", text: "Sorry, the PDF could not be created. Try Print and choose “Save as PDF” instead." });
    }
  }

  return (
    <div className="creator">
      <section className="creator-form no-print" aria-label="Your details">
        <h2>1. Fill in the details</h2>
        <NdaForm values={values} errors={showErrors ? errors : {}} onChange={changeValues} />
      </section>

      <section className="creator-preview" aria-label="Your Mutual NDA">
        <div className="toolbar no-print">
          <h2>2. Review, edit, and print or download</h2>
          <div className="actions">
            <label className="switch">
              <input type="checkbox" checked={editing} onChange={(e) => setEditing(e.target.checked)} />
              Edit text
            </label>
            {edited && (
              <button type="button" className="secondary" onClick={() => window.confirm("Discard your text edits?") && resetEdits()}>
                Undo all edits
              </button>
            )}
            <button type="button" className="secondary" onClick={print}>Print</button>
            <button type="button" onClick={download}>Download PDF</button>
          </div>
          {editing && (
            <p className="note">
              Click anywhere in the agreement to change its wording. The attribution and attorney-review
              notices can’t be edited. Your edits are not saved: print or download before leaving the page.
            </p>
          )}
          {showErrors && errorCount > 0 && (
            <p className="status error" role="alert">
              Fill in {errorCount === 1 ? "1 required field" : `${errorCount} required fields`} first (marked in the form).
            </p>
          )}
          {status && (
            <p className={`status ${status.kind}`} role={status.kind === "error" ? "alert" : "status"}>
              {status.text}
            </p>
          )}
        </div>

        <article
          ref={documentRef}
          key={documentKey}
          className={editing ? "document editing" : "document"}
          aria-label={TITLE}
        >
          <section className="doc-part">
            <DocumentPartView part={template.coverPage} resolve={resolve} editable={editing} onEdit={markEdited} />
          </section>
          <section className="doc-part" data-page-break="">
            <DocumentPartView part={template.standardTerms} resolve={resolve} editable={editing} onEdit={markEdited} />
          </section>
          <footer className="doc-notice" contentEditable={false}>
            <p>
              <em>
                This copy was completed with Nearly Binding’s Mutual NDA creator. The Cover Page blanks were
                filled in with the parties’ details, and the text may have been edited by the user.
              </em>
            </p>
          </footer>
        </article>
      </section>
    </div>
  );
}
