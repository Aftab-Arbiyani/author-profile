/**
 * Transactional email for the ARC reader program, sent via Brevo.
 *
 * Follows the same graceful-degradation convention as lib/firestore.ts: when
 * BREVO_API_KEY is missing every send returns "not-configured" instead of
 * throwing, so flows that trigger email (apply, approve, sign-in) still
 * complete — the email is simply skipped and logged.
 *
 * Talks to Brevo's REST API with `fetch` rather than the `@getbrevo/brevo`
 * SDK. It is a single POST, so the SDK would buy nothing but a large dependency
 * and its bundling quirks under Next.js.
 */

export type SendResult = "sent" | "not-configured" | "error";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.aftabarbiyani.com";

const DEFAULT_FROM = "Aftab Arbiyani <arc@aftabarbiyani.com>";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

/**
 * Ceiling on a single send.
 *
 * Sign-in sends run inside `after()` (see app/api/arc/signin/route.ts), which
 * keeps the serverless invocation alive until they settle — so a provider that
 * accepts the connection and then stalls would hold it open indefinitely
 * without this.
 */
const SEND_TIMEOUT_MS = 10_000;

export function hasEmailConfig() {
  return Boolean(process.env.BREVO_API_KEY);
}

/**
 * Splits `EMAIL_FROM` into the `{ name, email }` shape Brevo expects.
 *
 * The variable keeps the familiar `"Aftab Arbiyani <arc@aftabarbiyani.com>"`
 * form that Resend took directly, so no deployment has to change its value —
 * only this module knows the difference. A bare address with no display name
 * works too.
 */
function sender(): { name?: string; email: string } {
  const raw = (process.env.EMAIL_FROM ?? DEFAULT_FROM).trim();
  const match = raw.match(/^(.*?)\s*<\s*([^<>\s]+)\s*>$/);

  if (!match) {
    return { email: raw };
  }

  const name = match[1].trim().replace(/^"(.*)"$/, "$1").trim();

  return name ? { name, email: match[2] } : { email: match[2] };
}

/** Minimal HTML shell shared by every ARC email. Content must be pre-escaped. */
function emailShell(bodyHtml: string) {
  return `<div style="font-family: Georgia, 'Times New Roman', serif; color: #171512; max-width: 560px; margin: 0 auto; padding: 24px; line-height: 1.6;">
${bodyHtml}
<p style="margin-top: 32px; color: #6b645c; font-size: 13px;">Aftab Arbiyani · <a href="${SITE_URL}" style="color: #6b645c;">aftabarbiyani.com</a></p>
</div>`;
}

/** Escapes user-provided strings (names) before interpolation into email HTML. */
function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function send(
  fnName: string,
  to: string,
  subject: string,
  html: string,
): Promise<SendResult> {
  const apiKey = process.env.BREVO_API_KEY;

  if (!apiKey) {
    console.warn(`[${fnName}] BREVO_API_KEY not set — email to ${to} skipped.`);
    return "not-configured";
  }

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: sender(),
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      // Never let a framework cache sit in front of an email send.
      cache: "no-store",
    });

    // Brevo answers 201 Created on success.
    if (!res.ok) {
      // Brevo's error bodies carry a code and message about the request, not a
      // copy of it — so this is safe to log, unlike `html`, which for a
      // magic-link send contains a live single-use credential. Truncated
      // regardless, since an error page from a proxy could be anything.
      let detail = "";

      try {
        detail = (await res.text()).slice(0, 300);
      } catch {
        detail = "(no response body)";
      }

      console.error(`[${fnName}] Brevo returned ${res.status}: ${detail}`);
      return "error";
    }

    return "sent";
  } catch (err) {
    // Covers the abort above and any network-level failure. The error is logged
    // without the payload for the same reason as above.
    console.error(
      `[${fnName}] Brevo request failed:`,
      err instanceof Error ? err.message : err,
    );
    return "error";
  }
}

/**
 * Magic sign-in link. The URL carries the raw single-use token (15-minute
 * TTL), so this email must never be logged with its contents.
 */
export async function sendMagicLinkEmail(
  email: string,
  url: string,
): Promise<SendResult> {
  return send(
    "sendMagicLinkEmail",
    email,
    "Your reading library sign-in link",
    emailShell(`<p>Hello,</p>
<p>Use the button below to sign in to your reading library. The link works once and expires in 15 minutes.</p>
<p style="margin: 28px 0;"><a href="${url}" style="background: #171512; color: #f5f1e8; padding: 12px 24px; border-radius: 24px; text-decoration: none;">Sign in to your library</a></p>
<p style="color: #6b645c; font-size: 14px;">If you didn't request this link, you can safely ignore this email.</p>`),
  );
}

/** Confirmation that an ARC application was received. */
export async function sendApplicationReceivedEmail(
  email: string,
  name: string,
): Promise<SendResult> {
  return send(
    "sendApplicationReceivedEmail",
    email,
    "Your Christmas reading gift request",
    emailShell(`<p>Hi ${esc(name)},</p>
<p>Thanks for asking for a copy of The Probationers. I look at every request myself and will get back to you soon.</p>
<p>— Aftab</p>`),
  );
}

/**
 * Approval notice. Deliberately links to /arc/signin rather than embedding a
 * magic link — a 15-minute token would be dead before most people open the
 * email. The reader requests their own fresh link when they're ready.
 */
export async function sendApplicationApprovedEmail(
  email: string,
  name: string,
): Promise<SendResult> {
  return send(
    "sendApplicationApprovedEmail",
    email,
    "Your Christmas reading gift is ready",
    emailShell(`<p>Hi ${esc(name)},</p>
<p>Merry Christmas! Your request is approved, and your free copy is waiting for you. It stays open for 30 days.</p>
<p style="margin: 28px 0;"><a href="${SITE_URL}/arc/signin" style="background: #171512; color: #f5f1e8; padding: 12px 24px; border-radius: 24px; text-decoration: none;">Sign in to your library</a></p>
<p>Enter this email address on the sign-in page and you'll receive a one-time link — no password needed.</p>
<p>If you'd like to share an honest review when you finish, I'd be grateful. There's no obligation.</p>
<p>— Aftab</p>`),
  );
}

/**
 * Best-effort note to the author when something needs attention (a new
 * application, a new pending review). Requires ARC_NOTIFY_EMAIL.
 */
export async function sendAuthorNotification(
  subject: string,
  bodyHtml: string,
): Promise<SendResult> {
  const notifyEmail = process.env.ARC_NOTIFY_EMAIL;

  if (!notifyEmail) {
    return "not-configured";
  }

  return send("sendAuthorNotification", notifyEmail, subject, emailShell(bodyHtml));
}
