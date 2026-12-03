/**
 * A user's review of one template: a status and a note per clause.
 *
 * For now reviews are kept only in this browser (localStorage). User accounts
 * and server-side document storage are planned; when they land, add another
 * `ReviewStore` (e.g. one backed by the API) and pass it to the workspace.
 * Nothing else needs to change.
 */

export const STATUSES = ["unreviewed", "reviewed", "ask", "concern"] as const;
export type ClauseStatus = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<ClauseStatus, string> = {
  unreviewed: "Not reviewed",
  reviewed: "Reviewed",
  ask: "Ask an attorney",
  concern: "Concern",
};

export type ClauseReview = { status: ClauseStatus; note: string };

export type Review = {
  /** ISO time of the last change, or null if nothing has been recorded. */
  updatedAt: string | null;
  clauses: Record<string, ClauseReview>;
};

export const EMPTY_REVIEW: Review = Object.freeze({ updatedAt: null, clauses: Object.freeze({}) }) as Review;
export const EMPTY_CLAUSE: ClauseReview = Object.freeze({ status: "unreviewed", note: "" }) as ClauseReview;

/** Where reviews live. Shaped for `useSyncExternalStore`: `get` returns the same object until it changes. */
export interface ReviewStore {
  /** Shown to the user, e.g. "Saved only in this browser". */
  readonly location: string;
  get(): Review;
  /** Replaces one clause's review; a clause back at "Not reviewed" with no note is removed. */
  setClause(clauseId: string, review: ClauseReview): void;
  clear(): void;
  subscribe(listener: () => void): () => void;
}

const KEY_PREFIX = "nearly-binding:review:v1:";

/** Reads a stored review, dropping anything malformed rather than failing. */
export function parseReview(json: string | null): Review {
  if (!json) return EMPTY_REVIEW;
  try {
    const data = JSON.parse(json) as unknown;
    if (!data || typeof data !== "object") return EMPTY_REVIEW;
    const { updatedAt, clauses } = data as { updatedAt?: unknown; clauses?: unknown };
    const out: Record<string, ClauseReview> = {};
    if (clauses && typeof clauses === "object") {
      for (const [id, value] of Object.entries(clauses)) {
        const { status, note } = (value ?? {}) as { status?: unknown; note?: unknown };
        if (!STATUSES.includes(status as ClauseStatus)) continue;
        out[id] = { status: status as ClauseStatus, note: typeof note === "string" ? note : "" };
      }
    }
    return { updatedAt: typeof updatedAt === "string" ? updatedAt : null, clauses: out };
  } catch {
    return EMPTY_REVIEW;
  }
}

/** Progress counts for a set of clause ids. */
export function summarize(review: Review, clauseIds: string[]): Record<ClauseStatus, number> {
  const counts: Record<ClauseStatus, number> = { unreviewed: 0, reviewed: 0, ask: 0, concern: 0 };
  for (const id of clauseIds) counts[(review.clauses[id] ?? EMPTY_CLAUSE).status]++;
  return counts;
}

/**
 * A review stored in the browser's localStorage under the template's slug.
 * Pass `storage` in tests. Other tabs' changes arrive through the `storage` event.
 */
export function browserReviewStore(
  slug: string,
  storage: Storage | null = typeof window === "undefined" ? null : window.localStorage,
  now: () => Date = () => new Date(),
): ReviewStore {
  const key = KEY_PREFIX + slug;
  const listeners = new Set<() => void>();
  let cached: { raw: string | null; review: Review } | null = null;

  const read = (): string | null => {
    try {
      return storage?.getItem(key) ?? null;
    } catch {
      return null; // Storage can be blocked (privacy modes); the review then lasts for this visit only.
    }
  };
  let memory: string | null = null;
  const raw = () => (storage ? read() ?? memory : memory);

  const write = (review: Review) => {
    const json = Object.keys(review.clauses).length ? JSON.stringify(review) : null;
    memory = json;
    try {
      if (json) storage?.setItem(key, json);
      else storage?.removeItem(key);
    } catch {
      // Quota or blocked storage: keep the in-memory copy.
    }
    listeners.forEach((listener) => listener());
  };

  const store: ReviewStore = {
    location: "Saved only in this browser",
    get() {
      const current = raw();
      if (!cached || cached.raw !== current) cached = { raw: current, review: parseReview(current) };
      return cached.review;
    },
    setClause(clauseId, review) {
      const clauses = { ...store.get().clauses };
      if (review.status === "unreviewed" && !review.note.trim()) delete clauses[clauseId];
      else clauses[clauseId] = { status: review.status, note: review.note };
      write({ updatedAt: now().toISOString(), clauses });
    },
    clear() {
      write(EMPTY_REVIEW);
    },
    subscribe(listener) {
      listeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === key) listener();
      };
      if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
      };
    },
  };
  return store;
}
