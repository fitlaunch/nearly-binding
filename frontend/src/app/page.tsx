import Link from "next/link";

export default function Home() {
  return (
    <main className="page home">
      <h1>Nearly Binding</h1>
      <p>Basic legal document templates and plain-language research to help you prepare before talking to a lawyer.</p>
      <ul className="tools">
        <li>
          <Link href="/mutual-nda">Create a Mutual NDA</Link>
          <span>Fill in, edit, print, or download a mutual non-disclosure agreement.</span>
        </li>
      </ul>
      <p className="disclaimer">
        <strong>Not legal advice.</strong> Nearly Binding is not a law firm, and nothing here creates an
        attorney-client relationship.
      </p>
    </main>
  );
}
