import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NdaCreator } from "@/components/NdaCreator";
import { loadNdaTemplate } from "@/lib/nda/template";

export const metadata: Metadata = {
  title: "Create a Mutual NDA | Nearly Binding",
  description: "Fill in, edit, print, or download a Common Paper Mutual Non-Disclosure Agreement.",
};

// Read once at build time; the source templates are never changed.
const template = loadNdaTemplate();

export default function MutualNdaPage() {
  return (
    <main className="page">
      <header className="page-header no-print">
        <p className="crumbs">
          <Link href="/templates">Document templates</Link> /{" "}
          <Link href="/templates?area=confidentiality">Confidentiality &amp; NDAs</Link>
        </p>
        <h1>Create a Mutual NDA</h1>
        <p>
          Fill in the form and the{" "}
          <a href="https://commonpaper.com/standards/mutual-nda/1.0" target="_blank" rel="noopener noreferrer">
            Common Paper Mutual NDA
          </a>{" "}
          updates as you type. Then edit the wording if you need to, and print it or download a PDF.
        </p>
        <p className="privacy">
          <strong>Private by design:</strong> everything you type stays in your browser. Nothing is sent to
          our servers or saved, so closing this page clears it.
        </p>
        <p className="disclaimer">
          <strong>Draft for Attorney Review — Not Legal Advice.</strong> Nearly Binding is not a law firm, and
          this tool does not create an attorney-client relationship. Have a licensed attorney review the
          agreement before you rely on it.
        </p>
      </header>
      <Suspense fallback={<p className="loading">Loading the form…</p>}>
        <NdaCreator template={template} />
      </Suspense>
    </main>
  );
}
