"use client";

import { Analytics } from "@vercel/analytics/react";

/**
 * Vercel Analytics, with the magic-link token scrubbed from every recorded URL.
 *
 * `/arc/verify?token=…` carries a live, single-use credential in its query
 * string, and this component mounts on every page including that one. A token
 * captured before the reader presses Continue is a full account takeover inside
 * its 15-minute window, so it must not reach an analytics store, a log, or a
 * dashboard — none of which are places a credential belongs, however short its
 * life.
 *
 * A client component purely because `beforeSend` is a function prop, which
 * cannot cross the server/client boundary from the root layout.
 */
export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        try {
          const url = new URL(event.url);

          // Belt and braces: drop the token wherever it appears, and drop the
          // entire query string on the verify route, so a future parameter
          // added there is scrubbed without anyone having to remember to.
          if (url.pathname.startsWith("/arc/verify")) {
            url.search = "";
          } else if (url.searchParams.has("token")) {
            url.searchParams.delete("token");
          } else {
            return event;
          }

          return { ...event, url: url.toString() };
        } catch {
          // An unparseable URL is not worth reporting at the cost of possibly
          // shipping a token; drop the event instead.
          return null;
        }
      }}
    />
  );
}
