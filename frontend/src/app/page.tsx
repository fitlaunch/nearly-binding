import Link from "next/link";
import { loadCatalog } from "@/lib/catalog/catalog";
import { AREAS } from "@/lib/catalog/config";

// Read once at build time.
const catalog = loadCatalog();
const areas = AREAS.map((area) => ({ ...area, count: catalog.filter((t) => t.area === area.id).length })).filter(
  (area) => area.count > 0,
);

export default function Home() {
  return (
    <main className="page home">
      <section className="hero">
        <h1>Legal documents, ready for your attorney</h1>
        <p>
          Find a starting-point template for your business or personal matter, fill it in, and bring a clean draft
          to a lawyer. {catalog.length} templates from openly licensed publishers and state statutes.
        </p>
        <form action="/templates" className="hero-search" role="search">
          <label htmlFor="home-search" className="visually-hidden">Search templates</label>
          <input id="home-search" type="search" name="q" placeholder="Search templates, e.g. offer letter, lease, NDA" />
          <button type="submit">Search</button>
        </form>
        <p className="hero-links">
          <Link href="/templates">Browse all templates</Link>
        </p>
      </section>

      <section className="featured">
        <h2>Fill in online</h2>
        <ul className="tools">
          <li>
            <Link href="/mutual-nda">Create a Mutual NDA</Link>
            <span>
              Fill in, edit, print, or download a mutual non-disclosure agreement based on the Common Paper standard.
            </span>
          </li>
        </ul>
      </section>

      <section>
        <h2>Browse by area</h2>
        <ul className="area-grid">
          {areas.map((area) => (
            <li key={area.id}>
              <Link href={`/templates?area=${area.id}`}>
                <strong>{area.label}</strong>
                <span>{area.blurb}</span>
                <span className="count">{area.count} {area.count === 1 ? "template" : "templates"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="disclaimer">
        <strong>Not legal advice.</strong> Nearly Binding is not a law firm, and nothing here creates an
        attorney-client relationship.
      </p>
    </main>
  );
}
