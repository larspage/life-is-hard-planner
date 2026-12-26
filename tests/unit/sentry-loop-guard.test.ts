import { describe, expect, it } from "vitest";
import {
  isPortalIngestEvent,
  isPortalIngestReport,
  isPortalIngestTransaction,
} from "@/lib/sentry-loop-guard";

/**
 * Loop-guard tests. The app's own envelope POST to the portal must never
 * be reported back to the portal (each report spawns another).
 */

describe("isPortalIngestReport", () => {
  it("matches a transaction name with an HTTP verb and absolute URL", () => {
    expect(
      isPortalIngestReport({
        transaction: "POST https://portal.mrbrooks.biz/api/lifeos/envelope",
      }),
    ).toBe(true);
  });

  it("matches a path-only transaction name", () => {
    expect(isPortalIngestReport({ transaction: "/api/lifeos/envelope" })).toBe(
      true,
    );
  });

  it("matches a path-only description with trailing slash", () => {
    expect(isPortalIngestReport({ description: "/api/lifeos/envelope/" })).toBe(
      true,
    );
  });

  it("matches a portal ingest route in contexts.trace.data", () => {
    expect(
      isPortalIngestReport({
        contexts: {
          trace: {
            data: {
              "http.url.full":
                "https://portal.mrbrooks.biz/api/lifeos/envelope",
            },
          },
        },
      }),
    ).toBe(true);
  });

  it("matches request.url", () => {
    expect(
      isPortalIngestReport({
        request: { url: "https://portal.mrbrooks.biz/api/lifeos/envelope" },
      }),
    ).toBe(true);
  });

  it("matches the portal host with a non-api path ending in /envelope", () => {
    expect(
      isPortalIngestReport({
        transaction: "POST https://portal.mrbrooks.biz/ingest/envelope",
      }),
    ).toBe(true);
  });

  it("matches any slug for /api/<slug>/envelope on any host", () => {
    expect(
      isPortalIngestReport({
        transaction: "POST https://other.example/api/anything/envelope",
      }),
    ).toBe(true);
  });

  it("rejects unrelated routes and URLs", () => {
    expect(isPortalIngestReport({ transaction: "GET /" })).toBe(false);
    expect(
      isPortalIngestReport({ transaction: "/api/lifeos/pageview" }),
    ).toBe(false);
    expect(
      isPortalIngestReport({ transaction: "/_next/static/chunk.js" }),
    ).toBe(false);
    expect(
      isPortalIngestReport({ transaction: "https://example.com/envelope" }),
    ).toBe(false);
    expect(isPortalIngestReport({})).toBe(false);
  });

  it("does not throw on empty or missing fields", () => {
    expect(() => isPortalIngestReport({})).not.toThrow();
    expect(() =>
      isPortalIngestReport({ transaction: "", description: "" }),
    ).not.toThrow();
    expect(() =>
      isPortalIngestReport({
        request: {},
        contexts: { trace: {} },
      }),
    ).not.toThrow();
    expect(() =>
      isPortalIngestReport({
        contexts: { trace: { data: { "http.url.full": undefined } } },
      }),
    ).not.toThrow();
    expect(isPortalIngestReport({ transaction: "" })).toBe(false);
  });

  it("exports aliases matching isPortalIngestReport", () => {
    expect(isPortalIngestEvent).toBe(isPortalIngestReport);
    expect(isPortalIngestTransaction).toBe(isPortalIngestReport);
  });
});
