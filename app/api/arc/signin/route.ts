import { NextResponse, after } from "next/server";
import {
  checkAndStampMagicLinkThrottle,
  createMagicLinkToken,
  getArcReader,
} from "@/lib/arc";
import { hasEmailConfig, sendMagicLinkEmail } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.aftabarbiyani.com";

/**
 * Every outcome below the validation check returns this same body. Whether the
 * address is unknown, revoked, or throttled must be indistinguishable to the
 * caller — otherwise the endpoint becomes a directory of who is an ARC reader.
 */
const GENERIC_OK = { ok: true, status: "sent" };

/**
 * Does the work that depends on *which* address was submitted. Runs after the
 * response has already been sent (see the `after()` call below), so none of it
 * can influence what the caller observes.
 */
async function dispatchMagicLink(email: string) {
  const reader = await getArcReader(email);

  if (!reader || reader.status !== "active") {
    console.warn("[arc/signin] no active reader for the submitted address");
    return;
  }

  const throttle = await checkAndStampMagicLinkThrottle(email);

  if (throttle !== "ok") {
    console.warn(`[arc/signin] send suppressed (${throttle})`);
    return;
  }

  const token = await createMagicLinkToken(email);

  if (!token) {
    console.error("[arc/signin] could not mint a magic-link token");
    return;
  }

  // The raw token only ever exists in this URL — never logged, never stored.
  const result = await sendMagicLinkEmail(
    email,
    `${SITE_URL}/arc/verify?token=${token}`,
  );

  if (result !== "sent") {
    console.error(`[arc/signin] magic-link send failed (${result})`);
  }
}

/**
 * Requests a magic link.
 *
 * The response must reveal nothing about the submitted address, and a matching
 * body is not enough on its own: an unknown address used to return after a
 * single Firestore read, while a real reader fell through a transaction, a token
 * write, and an awaited round-trip to the email provider. That difference is hundreds of
 * milliseconds and trivially measurable, which leaked exactly what the uniform
 * body was written to hide.
 *
 * So everything address-dependent now runs in `after()`, once the response is
 * already on the wire. What happens before it — parsing, the honeypot, the
 * format check, and the global email-config check — is identical for every
 * address, which makes the timing identical too.
 *
 * The cost is that a send failure can no longer surface to the caller. That is
 * the right trade regardless: those error responses only ever fired for real
 * readers, so they were an enumeration oracle of their own.
 */
export async function POST(req: Request) {
  let email = "";
  let honeypot = "";

  try {
    const body = await req.json();
    email = typeof body?.email === "string" ? body.email.trim() : "";
    honeypot = typeof body?.company === "string" ? body.company.trim() : "";
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (honeypot) {
    return NextResponse.json(GENERIC_OK);
  }

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  // Whether email is configured at all is a property of the deployment, not of
  // the submitted address, so answering it up front leaks nothing — and without
  // it a misconfigured site would silently swallow every sign-in request.
  if (!hasEmailConfig()) {
    return NextResponse.json(
      { error: "Sign-in email isn't configured yet. Please contact the author." },
      { status: 503 },
    );
  }

  after(() => dispatchMagicLink(email));

  return NextResponse.json(GENERIC_OK);
}
