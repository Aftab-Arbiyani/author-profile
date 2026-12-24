import Link from "next/link";
import { storeUrl, AMAZON_LINK_REL } from "@/lib/amazon";
import { detectStoreCode } from "@/lib/detect-store";
import {
  APPLE_BOOKS_URL,
  APPLE_BOOKS_LINK_REL,
  APPLE_BOOKS_CREDIT,
} from "@/lib/apple-books";

/**
 * Site-wide footer: copyright line plus Blog and region-aware Amazon links.
 *
 * Self-contained async server component — it detects the visitor's Amazon
 * store from request headers itself, so pages can render `<SiteFooter />`
 * with no props. `detectStoreCode` only reads headers, so calling it again
 * here is cheap even on pages that already resolved a store code.
 */
export async function SiteFooter() {
  const storeCode = await detectStoreCode();

  return (
    <footer className="siteFooter">
      <div className="footerLegal">
        <span>&copy; 2026 Aftab Arbiyani</span>
        <small>{APPLE_BOOKS_CREDIT}</small>
      </div>
      {/* On desktop the groups flatten into one row of links; on phones they
          become two labelled columns so the footer doesn't wrap into a jumble. */}
      <div className="footerLinks">
        <nav className="footerGroup" aria-label="Site">
          <span className="footerGroupTitle">Explore</span>
          <Link href="/">Home</Link>
          <Link href="/about">About</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/press">Press</Link>
          <Link href="/arc">Christmas Gift</Link>
        </nav>
        <nav className="footerGroup" aria-label="Find the book">
          <span className="footerGroupTitle">Find the book</span>
          <a
            href={storeUrl(storeCode, "B0GX33TZC3")}
            target="_blank"
            rel={AMAZON_LINK_REL}
          >
            Amazon
          </a>
          <a href={APPLE_BOOKS_URL} target="_blank" rel={APPLE_BOOKS_LINK_REL}>
            Apple Books
          </a>
          <a
            href="https://www.goodreads.com/author/show/70322137.Aftab_Arbiyani"
            target="_blank"
            rel="noopener noreferrer"
          >
            Goodreads
          </a>
        </nav>
        <a className="footerEmail" href="mailto:aftabarbiyani@gmail.com">
          aftabarbiyani@gmail.com
        </a>
      </div>
    </footer>
  );
}
