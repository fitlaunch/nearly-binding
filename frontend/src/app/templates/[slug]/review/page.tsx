import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewWorkspace, type ReviewClause, type ReviewDocument } from "@/components/review/ReviewWorkspace";
import { stateName } from "@/config/states";
import { findTemplate, loadCatalog, readTemplateMarkdown, renderTemplateHtml } from "@/lib/catalog/catalog";
import { areaLabel, typeLabel } from "@/lib/catalog/config";
import { splitClauses } from "@/lib/review/clauses";
import "./review.css";

export function generateStaticParams() {
  return loadCatalog().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/templates/[slug]/review">): Promise<Metadata> {
  const template = findTemplate((await params).slug);
  if (!template) return { title: "Template not found | Nearly Binding" };
  return {
    title: `Review ${template.name} | Nearly Binding`,
    description: `Go through ${template.name} clause by clause and note questions for an attorney.`,
  };
}

/**
 * The params are read inside <Suspense> so navigation can show the shell at
 * once (Next.js "instant" navigation). Every template is still prerendered.
 */
export default function ReviewPage({ params }: PageProps<"/templates/[slug]/review">) {
  return (
    <Suspense fallback={<p className="page loading">Loading the clause review…</p>}>
      <Review params={params} />
    </Suspense>
  );
}

async function Review({ params }: { params: PageProps<"/templates/[slug]/review">["params"] }) {
  const template = findTemplate((await params).slug);
  if (!template) notFound();

  // Split and rendered at build time; the template text is shown exactly as published.
  const { clauses, notice } = splitClauses(readTemplateMarkdown(template));
  const reviewClauses: ReviewClause[] = clauses.map(({ id, number, title, markdown }) => ({
    id,
    number,
    title,
    html: renderTemplateHtml(markdown),
  }));

  const doc: ReviewDocument = {
    slug: template.slug,
    name: template.name,
    description: template.description,
    editable: template.editable,
    details: [
      { label: "Area", value: areaLabel(template.area) },
      { label: "Type", value: typeLabel(template.type) },
      { label: "State", value: template.state ? `${stateName(template.state) ?? template.state} only` : "Not state-specific" },
      ...(template.governingLaw ? [{ label: "Written for", value: `${template.governingLaw} law` }] : []),
      { label: "Source", value: template.source, href: template.sourceUrl },
      ...(template.via ? [{ label: "Collected via", value: template.via.name, href: template.via.url }] : []),
      { label: "License", value: template.license, href: template.licenseUrl },
      ...(template.attribution ? [{ label: "Attribution", value: template.attribution }] : []),
    ],
    source: template.source,
    license: template.license,
    noticeHtml: notice ? renderTemplateHtml(notice) : null,
  };

  return <ReviewWorkspace doc={doc} clauses={reviewClauses} />;
}
