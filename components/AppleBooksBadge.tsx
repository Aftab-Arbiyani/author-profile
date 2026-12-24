import Image from "next/image";
import { APPLE_BOOKS_URL, APPLE_BOOKS_LINK_REL } from "@/lib/apple-books";

// Official "Get it on Apple Books" lockup from Apple's marketing toolbox
// (black type, for light backgrounds). Do not edit, recolor or crop the SVG:
// Apple's guidelines forbid modifying the artwork.
const BADGE_SRC = "/badges/get-it-on-apple-books-black.svg";
const BADGE_RATIO = 125.8505 / 26.7537;

type Props = {
  /** Rendered height in px. Apple's minimum for the lockup is 27px. */
  height?: number;
};

/** Linked Apple Books badge. Use at most one per page. */
export function AppleBooksBadge({ height = 40 }: Props) {
  const h = Math.max(27, height);
  return (
    <a
      className="appleBooksBadge"
      href={APPLE_BOOKS_URL}
      target="_blank"
      rel={APPLE_BOOKS_LINK_REL}
    >
      <Image
        src={BADGE_SRC}
        alt="Get it on Apple Books"
        width={Math.round(h * BADGE_RATIO)}
        height={h}
        unoptimized
      />
    </a>
  );
}
