"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { reviewToMarkdown } from "@/lib/review/export";
import {
  browserReviewStore,
  EMPTY_CLAUSE,
  EMPTY_REVIEW,
  STATUS_LABELS,
  STATUSES,
  summarize,
  type ClauseStatus,
  type ReviewStore,
} from "@/lib/review/store";

export type ReviewClause = { id: string; number: string; title: string; html: string };
export type ReviewDocument = {
  slug: string;
  name: string;
  description: string;
  editable: boolean;
  details: { label: string; value: string; href?: string }[];
  source: string;
  license: string;
  /** The template's own attribution and attorney-review footer, if it has one. */
  noticeHtml: string | null;
};

type Filter = "all" | ClauseStatus;
type Panel = "nav" | "inspector" | null;

/** Wide enough for the inspector to sit beside the workspace instead of sliding over it. */
const PINNED_INSPECTOR = "(min-width: 1280px)";

/**
 * Document Review & Clause Checklist. Layout follows CLAUDE.md's UI rules:
 * left sidebar, center ledger, right inspector on desktop; drawers on tablet;
 * stacked cards with a bottom action bar on mobile.
 */
export function ReviewWorkspace({
  doc,
  clauses,
  store: givenStore,
}: {
  doc: ReviewDocument;
  clauses: ReviewClause[];
  /** Defaults to this browser's storage; accounts will pass a server-backed store. */
  store?: ReviewStore;
}) {
  const store = useMemo(() => givenStore ?? browserReviewStore(doc.slug), [givenStore, doc.slug]);
  const review = useSyncExternalStore(store.subscribe, store.get, () => EMPTY_REVIEW);

  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string | null>(clauses[0]?.id ?? null);
  const [panel, setPanel] = useState<Panel>(null);
  const [inspectorPinned, setInspectorPinned] = useState(true);
  const opener = useRef<HTMLElement | null>(null);

  const ids = useMemo(() => clauses.map((c) => c.id), [clauses]);
  const counts = summarize(review, ids);
  const done = clauses.length - counts.unreviewed;
  const visible = filter === "all" ? clauses : clauses.filter((c) => clauseReview(c.id).status === filter);
  const selected = clauses.find((c) => c.id === selectedId) ?? null;

  function clauseReview(id: string) {
    return review.clauses[id] ?? EMPTY_CLAUSE;
  }

  const update = (id: string, change: Partial<{ status: ClauseStatus; note: string }>) =>
    store.setClause(id, { ...clauseReview(id), ...change });

  const toggle = (id: string) => {
    setSelectedId(id);
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openPanel = (which: Exclude<Panel, null>, trigger: HTMLElement) => {
    opener.current = trigger;
    setPanel(which);
  };
  const closePanel = () => {
    setPanel(null);
    opener.current?.focus();
  };

  /** Desktop: collapse or expand the pinned inspector. Narrower: open it as a slide-over. */
  const toggleInspector = (trigger: HTMLElement) => {
    if (window.matchMedia(PINNED_INSPECTOR).matches) setInspectorPinned((pinned) => !pinned);
    else if (panel === "inspector") closePanel();
    else openPanel("inspector", trigger);
  };

  const jumpTo = (id: string) => {
    setSelectedId(id);
    setExpanded((current) => new Set(current).add(id));
    if (filter !== "all" && clauseReview(id).status !== filter) setFilter("all");
    setPanel(null);
    requestAnimationFrame(() => document.getElementById(`clause-${id}`)?.scrollIntoView({ block: "start" }));
  };

  const exportChecklist = () => {
    const markdown = reviewToMarkdown(doc, clauses, review, new Date());
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `${doc.slug}-review.md` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const clearReview = () => {
    if (window.confirm("Clear every status and note for this template? This can't be undone.")) store.clear();
  };

  // Escape closes an open drawer or slide-over.
  useEffect(() => {
    if (!panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePanel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [panel]);

  const allExpanded = visible.length > 0 && visible.every((c) => expanded.has(c.id));
  const progressText = `${done} of ${clauses.length} clauses checked`;

  return (
    <div className="rv" data-panel={panel ?? undefined} data-inspector={inspectorPinned ? "pinned" : "collapsed"}>
      {/* Sticky 56px bar on mobile; the page header on larger screens. */}
      <header className="rv-bar">
        <button type="button" className="icon-button rv-menu" aria-label="Contents and filters"
          aria-expanded={panel === "nav"} aria-controls="rv-nav"
          onClick={(e) => (panel === "nav" ? closePanel() : openPanel("nav", e.currentTarget))}>
          <Icon name="menu" />
        </button>
        <div className="rv-title">
          <p className="rv-crumbs">
            <Link href="/templates">Templates</Link> / <Link href={`/templates/${doc.slug}`}>{doc.name}</Link>
          </p>
          <h1>
            <span className="rv-kicker">Clause review</span> {doc.name}
          </h1>
        </div>
        <p className="rv-progress-text" aria-live="polite">{progressText}</p>
        <div className="rv-bar-actions">
          <button type="button" className="btn btn-secondary rv-wide" onClick={() => window.print()}>
            <Icon name="print" /> Print
          </button>
          <button type="button" className="btn btn-primary rv-wide" onClick={exportChecklist}>
            <Icon name="download" /> Export checklist
          </button>
          <button type="button" className="icon-button rv-narrow" aria-label="Export checklist" onClick={exportChecklist}>
            <Icon name="download" />
          </button>
          <button type="button" className="btn btn-secondary rv-details-toggle"
            aria-controls="rv-inspector" onClick={(e) => toggleInspector(e.currentTarget)}>
            <Icon name="panel" />
            <span className="rv-pinned-label">{inspectorPinned ? "Hide details" : "Show details"}</span>
            <span className="rv-sheet-label">Details</span>
          </button>
        </div>
      </header>

      <div className="rv-shell">
        <aside id="rv-nav" className="rv-nav" aria-label="Contents and filters">
          <div className="rv-sheet-head">
            <h2>Contents</h2>
            <button type="button" className="icon-button" aria-label="Close contents" onClick={closePanel}>
              <Icon name="close" />
            </button>
          </div>
          <section className="rv-section">
            <h2 className="rv-label">Progress</h2>
            <progress max={clauses.length} value={done} aria-label={progressText} />
            <p className="rv-small">{progressText}</p>
          </section>
          <section className="rv-section">
            <h2 className="rv-label" id="rv-filter-label">Show</h2>
            <ul className="rv-filters" aria-labelledby="rv-filter-label">
              {(["all", ...STATUSES] as Filter[]).map((f) => (
                <li key={f}>
                  <button type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {f !== "all" && <span className="dot" data-status={f} aria-hidden="true" />}
                    <span>{f === "all" ? "All clauses" : STATUS_LABELS[f]}</span>
                    <span className="rv-count">{f === "all" ? clauses.length : counts[f]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="rv-section rv-outline">
            <h2 className="rv-label">Outline</h2>
            <ol>
              {clauses.map((c) => (
                <li key={c.id}>
                  <a href={`#clause-${c.id}`} aria-current={c.id === selectedId ? "true" : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      jumpTo(c.id);
                    }}>
                    <span className="dot" data-status={clauseReview(c.id).status} aria-hidden="true" />
                    <span className="rv-outline-num">{c.number}</span>
                    <span>{c.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        </aside>

        <main className="rv-main" id="main">
          <div className="rv-main-head">
            <p className="rv-lede">{doc.description}</p>
            <p className="rv-storage">
              <Icon name="lock" /> {store.location}. Nothing you enter here is sent to Nearly Binding.
            </p>
            <div className="rv-tools">
              <button type="button" className="btn btn-secondary btn-small"
                onClick={() => setExpanded(allExpanded ? new Set() : new Set(visible.map((c) => c.id)))}>
                {allExpanded ? "Collapse all" : "Expand all"}
              </button>
              {filter !== "all" && (
                <p className="rv-small" aria-live="polite">
                  Showing {visible.length} {STATUS_LABELS[filter].toLowerCase()} ·{" "}
                  <button type="button" className="link-button" onClick={() => setFilter("all")}>show all</button>
                </p>
              )}
            </div>
          </div>

          {visible.length === 0 ? (
            <p className="rv-empty">No clauses are marked “{STATUS_LABELS[filter as ClauseStatus]}”.</p>
          ) : (
            <table className="ledger">
              <caption className="visually-hidden">Clauses in {doc.name}, with your review status and notes</caption>
              <thead>
                <tr>
                  <th scope="col" className="col-num">No.</th>
                  <th scope="col">Clause</th>
                  <th scope="col" className="col-status">Status</th>
                  <th scope="col" className="col-note">Note</th>
                </tr>
              </thead>
              {visible.map((c) => {
                const { status, note } = clauseReview(c.id);
                const open = expanded.has(c.id);
                return (
                  <tbody key={c.id} id={`clause-${c.id}`} className="ledger-clause"
                    data-selected={c.id === selectedId || undefined} data-status={status}>
                    <tr className="ledger-row">
                      <td className="col-num">{c.number || "–"}</td>
                      <th scope="row" className="col-title">
                        <button type="button" className="clause-toggle" aria-expanded={open}
                          aria-controls={`clause-text-${c.id}`} onClick={() => toggle(c.id)}>
                          <Icon name={open ? "chevron-down" : "chevron-right"} />
                          <span>{c.title}</span>
                        </button>
                      </th>
                      <td className="col-status">
                        <StatusSelect status={status} label={`Status of ${c.title}`}
                          onChange={(s) => update(c.id, { status: s })} />
                      </td>
                      <td className="col-note">
                        {note.trim() ? <span className="note-excerpt">{note}</span> : <span className="rv-none">No note</span>}
                      </td>
                    </tr>
                    {open && (
                      <tr className="ledger-detail">
                        <td colSpan={4} id={`clause-text-${c.id}`}>
                          <div className="clause-text" dangerouslySetInnerHTML={{ __html: c.html }} />
                          <label className="note-field">
                            <span>Your note for an attorney</span>
                            <textarea rows={3} value={note} placeholder="Questions, facts to check, or changes to ask about"
                              onChange={(e) => update(c.id, { note: e.target.value })} />
                          </label>
                        </td>
                      </tr>
                    )}
                  </tbody>
                );
              })}
            </table>
          )}

          {doc.noticeHtml && (
            <footer className="rv-notice" dangerouslySetInnerHTML={{ __html: doc.noticeHtml }} />
          )}
          <p className="rv-disclaimer">
            <strong>Draft for Attorney Review — Not Legal Advice.</strong> Nearly Binding is not a law firm. This
            checklist helps you prepare questions; it doesn&apos;t tell you whether a clause is right for you.
          </p>
        </main>

        <aside id="rv-inspector" className="rv-inspector" aria-label="Document details">
          <div className="rv-sheet-head">
            <h2>Details</h2>
            <button type="button" className="icon-button" aria-label="Close details" onClick={closePanel}>
              <Icon name="close" />
            </button>
          </div>

          {selected && (
            <section className="rv-section rv-selected">
              <h2 className="rv-label">Selected clause</h2>
              <p className="rv-selected-title">
                {selected.number && <span className="rv-outline-num">{selected.number}</span>} {selected.title}
              </p>
              <StatusSelect status={clauseReview(selected.id).status} label={`Status of ${selected.title}`}
                onChange={(s) => update(selected.id, { status: s })} />
              <label className="note-field">
                <span>Note</span>
                <textarea rows={4} value={clauseReview(selected.id).note}
                  placeholder="Questions, facts to check, or changes to ask about"
                  onChange={(e) => update(selected.id, { note: e.target.value })} />
              </label>
            </section>
          )}

          <section className="rv-section">
            <h2 className="rv-label">Review</h2>
            <dl className="rv-meta">
              {STATUSES.map((s) => (
                <div key={s}>
                  <dt><span className="badge-status" data-status={s}>{STATUS_LABELS[s]}</span></dt>
                  <dd>{counts[s]}</dd>
                </div>
              ))}
              <div>
                <dt>Last updated</dt>
                <dd>{review.updatedAt ? <LocalTime iso={review.updatedAt} /> : "Not started"}</dd>
              </div>
            </dl>
            <p className="rv-small">{store.location}. Clearing your browser data removes it.</p>
            <button type="button" className="btn btn-secondary btn-small" onClick={clearReview} disabled={!review.updatedAt}>
              Clear review
            </button>
          </section>

          <section className="rv-section">
            <h2 className="rv-label">Document</h2>
            <dl className="rv-meta rv-meta-stacked">
              {doc.details.map((d) => (
                <div key={d.label}>
                  <dt>{d.label}</dt>
                  <dd>{d.href ? <a href={d.href} target="_blank" rel="noopener noreferrer">{d.value}</a> : d.value}</dd>
                </div>
              ))}
            </dl>
            {!doc.editable && (
              <p className="rv-small">This template&apos;s license doesn&apos;t allow changes, so its text is shown exactly as published.</p>
            )}
          </section>
        </aside>
      </div>

      {panel && <div className="rv-scrim" aria-hidden="true" onClick={closePanel} />}

      {/* Mobile: primary actions within thumb reach. */}
      <nav className="rv-actions" aria-label="Review actions">
        <button type="button" onClick={(e) => openPanel("nav", e.currentTarget)}>
          <Icon name="menu" /> Contents
        </button>
        <button type="button" onClick={(e) => openPanel("inspector", e.currentTarget)}>
          <Icon name="panel" /> Details
        </button>
        <button type="button" onClick={exportChecklist}>
          <Icon name="download" /> Export
        </button>
        <button type="button" onClick={() => window.print()}>
          <Icon name="print" /> Print
        </button>
      </nav>
    </div>
  );
}

function StatusSelect({ status, label, onChange }: { status: ClauseStatus; label: string; onChange: (s: ClauseStatus) => void }) {
  return (
    <select className="status-select" data-status={status} aria-label={label} value={status}
      onChange={(e) => onChange(e.target.value as ClauseStatus)}>
      {STATUSES.map((s) => (
        <option key={s} value={s}>{STATUS_LABELS[s]}</option>
      ))}
    </select>
  );
}

/** Formats in the user's locale after hydration, so server and browser never disagree. */
function LocalTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    noSubscribe,
    () => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }),
    () => iso.slice(0, 10),
  );
  return <time dateTime={iso}>{text}</time>;
}
const noSubscribe = () => () => {};

const ICONS: Record<string, ReactNode> = {
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  download: <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" />,
  print: <path d="M7 9V4h10v5M7 17H5a1 1 0 01-1-1v-5a2 2 0 012-2h12a2 2 0 012 2v5a1 1 0 01-1 1h-2M7 14h10v6H7z" />,
  panel: <path d="M4 5h16v14H4zM14 5v14" />,
  lock: <path d="M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z" />,
  "chevron-right": <path d="M9 6l6 6-6 6" />,
  "chevron-down": <path d="M6 9l6 6 6-6" />,
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[name]}
    </svg>
  );
}
