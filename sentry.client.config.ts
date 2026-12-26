import * as Sentry from "@sentry/nextjs";
import {
  isPortalIngestEvent,
  isPortalIngestTransaction,
} from "@/lib/sentry-loop-guard";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_MR_BROOKS_DSN,
  tracesSampleRate: 0.1,
  environment: process.env.NEXT_PUBLIC_ENV ?? "development",
  release: process.env.NEXT_PUBLIC_GIT_SHA,
  // Never report the SDK's own envelope POST to the portal: that loop
  // fans out into millions of rows and 429s.
  beforeSend(event) {
    if (isPortalIngestEvent(event)) return null;
    // Surface unhandled-promise rejections in the browser console AND ship
    // them to the portal so 3am failures show up there, not just locally.
    if (event.environment === "development") {
      console.warn("[sentry/dev]", event.message, event.exception);
    }
    return event;
  },
  beforeSendTransaction(transaction) {
    if (isPortalIngestTransaction(transaction)) return null;
    return transaction;
  },
});
