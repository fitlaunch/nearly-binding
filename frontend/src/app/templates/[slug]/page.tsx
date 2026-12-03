import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badges } from "@/components/TemplateCatalog";
import { PrintButton } from "@/components/PrintButton";
import { stateName } from "@/config/states";
import {
  findTemplate,
  loadCatalog,
  readTemplateMarkdown,
  renderTemplateHtml,
  toSummary,
  type CatalogEntry,
} from "@/lib/catalog/catalog";
import { areaLabel, typeLabel } from "@/lib/catalog/config";

export function generateStaticParams() {
  return loadCatalog().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/templates/[slug]">): Promise<Metadata> {
  const template = findTemplate((await params).slug);
  if (!template) return { title: "Template not found | Nearly Binding" };
  return { title: `${template.name} | Nearly Binding`, description: template.description };
}

export default async function TemplatePage({ params }: PageProps<"/templates/[slug]">) {
  const template = findTemplate((await params).slug);
  if (!template) notFound();
  const html = renderTemplateHtml(readTemplateMarkdown(template));
  const related = loadCatalog()
    .filter((t) => t.area === template.area && t.slug !== template.slug)
    .slice(0, 6);

  return (
    <main className="page template-page">
      <header className="page-header">
        <p className="crumbs">
          <Link href="/templates">Document templates</Link> /{" "}
          <Link href={`/templates?area=${template.area}`}>{areaLabel(template.area)}</Link>
        </p>
        <h1>{template.name}</h1>
        <p>{template.description}</p>
        <Badges template={toSummary(template)} />
      </header>

      <div className="template-layout">
        <aside className="template-side">
          <NextStep template={template} />
          <section className="side-box no-print">
            <h2>Review it clause by clause</h2>
            <p>Mark each clause and write down questions for an attorney. Your notes stay in this browser.</p>
            <Link href={`/templates/${template.slug}/review`} className="button">
              Start a clause review
            </Link>
          </section>
          <Details template={template} />
          {template.signingRequirements && (
            <section className="side-box">
              <h2>Signing requirements</h2>
              <p>{template.signingRequirements}</p>
            </section>
          )}
          <p className="disclaimer">
            <strong>Draft for Attorney Review — Not Legal Advice.</strong> Nearly Binding is not a law firm.
            Have a licensed attorney review any document before you rely on it.
          </p>
          {related.length > 0 && (
            <section className="side-box no-print">
              <h2>More in {areaLabel(template.area)}</h2>
              <ul className="related">
                {related.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/templates/${t.slug}`}>{t.name}</Link>
                  </li>
                ))}
              </ul>
              <Link href={`/templates?area=${template.area}`}>See all</Link>
            </section>
          )}
        </aside>

        <article className="document template-text" aria-label={`${template.name} text`}
          dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </main>
  );
}

/** What the user can do with the template: open its fill-in tool, or read and print it. */
function NextStep({ template }: { template: CatalogEntry }) {
  if (template.creator) {
    return (
      <section className="side-box next-step no-print">
        <h2>Fill it in online</h2>
        <p>Complete this template with a guided form, edit the wording, and download a PDF.</p>
        <Link href={template.creator.href} className="button">
          {template.creator.label}
        </Link>
      </section>
    );
  }
  return (
    <section className="side-box next-step no-print">
      {template.editable ? (
        <>
          <h2>Read and print</h2>
          <p>
            A fill-in form for this template isn&apos;t available yet. You can read it here or print it. Blanks
            and bracketed text mark the details to fill in.
          </p>
        </>
      ) : (
        <>
          <h2>Use as published</h2>
          <p>
            This agreement&apos;s license ({template.license}) doesn&apos;t allow changes, so it is shown exactly as
            its publisher released it. Parties fill in the separate Cover Page or Key Terms the agreement refers
            to.
          </p>
        </>
      )}
      <div className="actions">
        <PrintButton />
      </div>
    </section>
  );
}

function Details({ template }: { template: CatalogEntry }) {
  return (
    <section className="side-box">
      <h2>About this template</h2>
      <dl className="details">
        <dt>Area</dt>
        <dd>{areaLabel(template.area)}</dd>
        <dt>Type</dt>
        <dd>{typeLabel(template.type)}</dd>
        <dt>State</dt>
        <dd>{template.state ? `${stateName(template.state) ?? template.state} only` : "Not state-specific"}</dd>
        {template.governingLaw && (
          <>
            <dt>Written for</dt>
            <dd>{template.governingLaw} law (check with an attorney before using it elsewhere)</dd>
          </>
        )}
        <dt>Source</dt>
        <dd>
          {template.sourceUrl ? (
            <a href={template.sourceUrl} target="_blank" rel="noopener noreferrer">{template.source}</a>
          ) : (
            template.source
          )}
          {template.via && (
            <>
              {" "}(via{" "}
              <a href={template.via.url} target="_blank" rel="noopener noreferrer">{template.via.name}</a>)
            </>
          )}
        </dd>
        <dt>License</dt>
        <dd>
          {template.licenseUrl ? (
            <a href={template.licenseUrl} target="_blank" rel="noopener noreferrer">{template.license}</a>
          ) : (
            template.license
          )}
        </dd>
        {template.attribution && (
          <>
            <dt>Attribution</dt>
            <dd>{template.attribution}</dd>
          </>
        )}
      </dl>
    </section>
  );
}
