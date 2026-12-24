import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "author_admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

/**
 * Minimum length for the cookie-signing key. The signed message is the fully
 * predictable string `author-admin.${expiresAt}`, so anyone who captures one
 * valid cookie can attack the key offline against known plaintext, at whatever
 * rate their hardware allows. The login throttle is irrelevant to that attack —
 * only key entropy is. 32 hex characters is 128 bits.
 */
const MIN_SESSION_SECRET_LENGTH = 32;

let warnedSharedSecret = false;
let warnedWeakSecret = false;

/**
 * The password typed at /admin/login.
 *
 * `BLOG_ADMIN_PASSWORD` is the value to set going forward. `BLOG_ADMIN_SECRET`
 * remains as a fallback so an existing deployment keeps working through the
 * migration — it used to be the only variable, serving as both password and
 * signing key.
 */
function getAdminPassword() {
  return process.env.BLOG_ADMIN_PASSWORD || process.env.BLOG_ADMIN_SECRET;
}

/**
 * The key that signs the session cookie — deliberately a different value from
 * the password.
 *
 * Sharing one value made the password recoverable from any captured cookie:
 * brute-force the key offline against the known plaintext above, and the result
 * *is* the credential. Two independent values break that direction entirely, and
 * a leaked cookie then costs at most one session rather than the account. A
 * human-memorable password is exactly the wrong shape for a signing key, which
 * is why the fallback below is a migration aid and not a resting place.
 */
function getSessionSecret() {
  const dedicated = process.env.BLOG_ADMIN_SESSION_SECRET?.trim();

  if (dedicated) {
    if (dedicated.length < MIN_SESSION_SECRET_LENGTH && !warnedWeakSecret) {
      warnedWeakSecret = true;
      console.error(
        `[admin-auth] BLOG_ADMIN_SESSION_SECRET is only ${dedicated.length} ` +
          `characters. Use at least ${MIN_SESSION_SECRET_LENGTH} ` +
          "(`openssl rand -hex 32`) — a short key can be recovered offline " +
          "from a single captured cookie.",
      );
    }

    return dedicated;
  }

  const shared = process.env.BLOG_ADMIN_SECRET;

  if (shared && !warnedSharedSecret) {
    warnedSharedSecret = true;
    console.error(
      "[admin-auth] BLOG_ADMIN_SESSION_SECRET is not set, so the admin " +
        "password is doubling as the cookie-signing key. Anyone who captures " +
        "one session cookie can brute-force the password offline from it. " +
        "Set BLOG_ADMIN_SESSION_SECRET (`openssl rand -hex 32`) and keep " +
        "BLOG_ADMIN_PASSWORD separate.",
    );
  }

  return shared;
}

/** Constant-time string equality that never throws on a length mismatch. */
function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/**
 * Session cookie value: `<expiresAt>.<hmac>`, where the HMAC signs the expiry
 * so it can't be forged or extended. Baking the expiry into the signed value
 * means the token self-expires — it's no longer a single constant string that
 * re-authenticates forever if it ever leaks.
 */
function signSession(secret: string, expiresAt: number) {
  const mac = createHmac("sha256", secret)
    .update(`author-admin.${expiresAt}`)
    .digest("hex");
  return `${expiresAt}.${mac}`;
}

function isValidSession(secret: string, value: string | undefined) {
  if (!value) return false;
  const dot = value.indexOf(".");
  if (dot <= 0) return false;
  const expiresAt = Number(value.slice(0, dot));
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  return safeEqual(value, signSession(secret, expiresAt));
}

export async function isAdminAuthenticated() {
  const secret = getSessionSecret();

  if (!secret) {
    return false;
  }

  const cookieStore = await cookies();
  return isValidSession(secret, cookieStore.get(COOKIE_NAME)?.value);
}

export async function loginAdmin(password: string) {
  const expected = getAdminPassword();
  const secret = getSessionSecret();

  if (!expected || !secret || !safeEqual(password, expected)) {
    return false;
  }

  const expiresAt = Date.now() + SESSION_TTL_MS;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, signSession(secret, expiresAt), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    path: "/",
  });

  return true;
}

export async function logoutAdmin() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
