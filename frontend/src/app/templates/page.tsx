import type { Metadata } from "next";
import { Suspense } from "react";
import { TemplateCatalog, TemplateCatalogFromUrl } from "@/components/TemplateCatalog";
import { loadCatalog, toSummary } from "@/lib/catalog/catalog";

export const metadata: Metadata = {
  title: "Document templates | Nearly Binding",
  description: "Search basic legal document templates for individuals and businesses. Not legal advice.",
};

// Read once at build time; the templates are never changed.
const templates = loadCatalog().map(toSummary);

export default function TemplatesPage() {
  return (
    <main className="page catalog-page">
      <header className="page-header">
        <h1>Document templates</h1>
        <p>
          Starting-point legal documents for individuals and businesses, from openly licensed publishers and
          state statutes. Open a template to read it and see where it comes from. Templates marked{" "}
          <strong>Fill-in form</strong> can be completed online and downloaded as a PDF.
        </p>
        <p className="disclaimer">
          <strong>Not legal advice.</strong> These are drafts for attorney review. Nearly Binding is not a law
          firm, and using a template does not create an attorney-client relationship.
        </p>
      </header>
      {/* Before the URL's filters are known, the full list renders so the page is never empty. */}
      <Suspense fallback={<TemplateCatalog templates={templates} />}>
        <TemplateCatalogFromUrl templates={templates} />
      </Suspense>
    </main>
  );
}
