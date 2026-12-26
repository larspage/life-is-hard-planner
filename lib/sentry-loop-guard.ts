/**
 * Loop guard for the portal DSN.
 *
 * All three Sentry configs post to the portal DSN
 * (`portal.mrbrooks.biz`). The SDK traces outbound HTTP; if its own
 * envelope POST to the portal is traced, each transaction becomes another
 * envelope, which is another transaction, and the portal fills up with
 * millions of rows (429s). Dropping portal ingest reports in
 * `beforeSend` / `beforeSendTransaction` breaks the loop.
 *
 * Dependency-free and edge-safe (no Node APIs, no SDK imports).
 */

const PORTAL_HOST = "portal.mrbrooks.biz";

/** Minimal structural view of an error event or a transaction. */
export interface ScrubbableReport {
  request?: { url?: string };
  contexts?: Record<string, unknown>;
  transaction?: string;
  description?: string;
}

function parseReportLocation(
  value: string,
): { host: string | null; path: string } | null {
  const withoutMethod = value.trim().replace(/^[A-Za-z]+\s+/, "");
  if (!withoutMethod) return null;
  if (/^https?:\/\//i.test(withoutMethod)) {
    try {
      const url = new URL(withoutMethod);
      return { host: url.hostname.toLowerCase(), path: url.pathname };
    } catch {
      return null;
    }
  }
  if (withoutMethod.startsWith("/")) {
    const path = withoutMethod.split(/[?#]/, 1)[0] ?? withoutMethod;
    return { host: null, path };
  }
  return null;
}

function isPortalIngestPath(host: string | null, path: string): boolean {
  const normalized = path.replace(/\/+$/, "");
  if (/^\/api\/[^/]+\/envelope$/i.test(normalized)) {
    return true;
  }
  return host === PORTAL_HOST && /\/envelope$/i.test(normalized);
}

/**
 * Does this event or transaction describe a request to a portal ingest
 * route?
 *
 * Returns `true` for `/api/<slug>/envelope` on any host, or any path
 * ending in `/envelope` on `portal.mrbrooks.biz`. Accepts absolute URLs
 * or path-only strings, with an optional leading HTTP-method verb.
 */
export function isPortalIngestReport(report: ScrubbableReport): boolean {
  if (!report || typeof report !== "object") return false;
  const trace = report.contexts?.trace as
    | { data?: Record<string, unknown> }
    | undefined;
  const data = trace?.data ?? {};
  const candidates: unknown[] = [
    report.transaction,
    report.description,
    report.request?.url,
    data["http.url.full"],
    data["url.full"],
    data["http.target"],
    data["url"],
  ];
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const location = parseReportLocation(candidate);
    if (location && isPortalIngestPath(location.host, location.path)) {
      return true;
    }
  }
  return false;
}

export const isPortalIngestEvent = isPortalIngestReport;
export const isPortalIngestTransaction = isPortalIngestReport;
