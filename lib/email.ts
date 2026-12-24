import nodemailer, { type Transporter } from "nodemailer";

/**
 * Transactional email for the ARC reader program, sent via Brevo.
 *
 * Two ways in, picked by which credentials are set:
 *
 *   1. SMTP relay — BREVO_SMTP_LOGIN + BREVO_SMTP_KEY (an `xsmtpsib-` key from
 *      Brevo → SMTP & API → SMTP). Sent with nodemailer over STARTTLS to
 *      smtp-relay.brevo.com:587. Preferred when both are set.
 *   2. REST API — BREVO_API_KEY (an `xkeysib-` key from the API keys tab),
 *      a single `fetch` POST, no SDK.
 *
 * The two key types are not interchangeable: an SMTP key sent to the REST API
 * is rejected with 401 "Key not found", and vice versa.
 *
 * Follows the same graceful-degradation convention as lib/firestore.ts: with no
 * credentials every send returns "not-configured" instead of throwing, so flows
 * that trigger email (apply, approve, sign-in) still complete — the email is
 * simply skipped and logged.
 */

export type SendResult = "sent" | "not-configured" | "error";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.aftabarbiyani.com";

const DEFAULT_FROM = "Aftab Arbiyani <arc@aftabarbiyani.com>";

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

const DEFAULT_SMTP_HOST = "smtp-relay.brevo.com";
const DEFAULT_SMTP_PORT = 587;

/**
 * Ceiling on a single send.
 *
 * Sign-in sends run inside `after()` (see app/api/arc/signin/route.ts), which
 * keeps the serverless invocation alive until they settle — so a provider that
 * accepts the connection and then stalls would hold it open indefinitely
 * without this.
 */
const SEND_TIMEOUT_MS = 10_000;

type Delivery =
  | { kind: "smtp"; host: string; port: number; login: string; key: string }
  | { kind: "api"; key: string };

function delivery(): Delivery | null {
  const login = process.env.BREVO_SMTP_LOGIN?.trim();
  const smtpKey = process.env.BREVO_SMTP_KEY?.trim();

  if (login && smtpKey) {
    const port = Number(process.env.BREVO_SMTP_PORT);
    return {
      kind: "smtp",
      host: process.env.BREVO_SMTP_HOST?.trim() || DEFAULT_SMTP_HOST,
      port: Number.isInteger(port) && port > 0 ? port : DEFAULT_SMTP_PORT,
      login,
      key: smtpKey,
    };
  }

  const apiKey = process.env.BREVO_API_KEY?.trim();
  return apiKey ? { kind: "api", key: apiKey } : null;
}

export function hasEmailConfig() {
  return delivery() !== null;
}

// One transporter per credential set, reused across sends within a
// warm serverless instance. Rebuilt if the credentials change (dev reloads).
let cachedTransport: { id: string; transporter: Transporter } | null = null;

function smtpTransport(d: Extract<Delivery, { kind: "smtp" }>) {
  const id = `${d.host}:${d.port}:${d.login}:${d.key}`;

  if (cachedTransport?.id !== id) {
    cachedTransport = {
      id,
      transporter: nodemailer.createTransport({
        host: d.host,
        port: d.port,
        // 465 is implicit TLS; 587/2525 upgrade with STARTTLS, which is then
        // required so credentials never cross the wire in clear text.
        secure: d.port === 465,
        requireTLS: d.port !== 465,
        auth: { user: d.login, pass: d.key },
        connectionTimeout: SEND_TIMEOUT_MS,
        greetingTimeout: SEND_TIMEOUT_MS,
        socketTimeout: SEND_TIMEOUT_MS,
      }),
    };
  }

  return cachedTransport.transporter;
}

/** RFC 5322 From header from the parsed sender. */
function fromHeader() {
  const { name, email } = sender();
  return name ? { name, address: email } : email;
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
  const d = delivery();

  if (!d) {
    console.warn(
      `[${fnName}] No Brevo credentials (BREVO_SMTP_LOGIN + BREVO_SMTP_KEY, or BREVO_API_KEY) — email to ${to} skipped.`,
    );
    return "not-configured";
  }

  return d.kind === "smtp"
    ? sendViaSmtp(fnName, d, to, subject, html)
    : sendViaApi(fnName, d.key, to, subject, html);
}

async function sendViaSmtp(
  fnName: string,
  d: Extract<Delivery, { kind: "smtp" }>,
  to: string,
  subject: string,
  html: string,
): Promise<SendResult> {
  try {
    await smtpTransport(d).sendMail({
      from: fromHeader(),
      to,
      subject,
      html,
    });
    return "sent";
  } catch (err) {
    // Log only the SMTP status, never the message: for a magic-link send `html`
    // holds a live single-use credential. nodemailer's error message describes
    // the server reply (e.g. "535 Authentication failed"), not the payload.
    const e = err as { responseCode?: number; code?: string; message?: string };
    console.error(
      `[${fnName}] Brevo SMTP send failed:`,
      e.responseCode ?? e.code ?? "",
      e.message ?? err,
    );
    return "error";
  }
}

async function sendViaApi(
  fnName: string,
  apiKey: string,
  to: string,
  subject: string,
  html: string,
): Promise<SendResult> {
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

      const hint = apiKey.startsWith("xsmtpsib-")
        ? " (BREVO_API_KEY holds an SMTP key — move it to BREVO_SMTP_KEY and set BREVO_SMTP_LOGIN)"
        : "";
      console.error(`[${fnName}] Brevo returned ${res.status}: ${detail}${hint}`);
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
