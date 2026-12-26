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
  beforeSend(event) {
    if (isPortalIngestEvent(event)) return null;
    return event;
  },
  beforeSendTransaction(transaction) {
    if (isPortalIngestTransaction(transaction)) return null;
    return transaction;
  },
});
