import { NextResponse } from "next/server";
import { requireActiveReader } from "@/lib/arc-auth";
import { saveArcProgress } from "@/lib/arc";

/**
 * Reading-position beacon for the ARC reader. Best-effort by design (modelled
 * on incrementBlogPostViews): it always answers { ok: true } so a failed save
 * never surfaces as an error mid-read, but it still verifies the session and
 * the book assignment before writing anything.
 *
 * Guarded by `requireActiveReader` rather than a hand-rolled session-plus-status
 * check, so that the reading-window expiry is enforced here exactly as it is on
 * the read page itself. The two drifting apart is how a surface quietly ends up
 * with a weaker guard than the one it belongs to.
 */
export async function POST(req: Request) {
  const reader = await requireActiveReader();

  if (!reader) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  let bookSlug = "";
  let chapterOrder = 0;
  let percent = 0;

  try {
    const body = await req.json();
    bookSlug = typeof body?.bookSlug === "string" ? body.bookSlug.trim() : "";
    chapterOrder = Number(body?.chapterOrder);
    percent = Number(body?.percent);
  } catch {
    return NextResponse.json({ ok: true });
  }

  if (
    !bookSlug ||
    bookSlug.length > 200 ||
    !Number.isFinite(chapterOrder) ||
    chapterOrder < 1 ||
    !Number.isFinite(percent)
  ) {
    return NextResponse.json({ ok: true });
  }

  // Don't record progress for a book this reader was never given.
  if (!reader.bookSlugs.includes(bookSlug)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  // The email comes from the signed session, never from the request body, so a
  // reader can only ever move their own bookmark.
  await saveArcProgress(reader.email, bookSlug, chapterOrder, percent);

  return NextResponse.json({ ok: true });
}
