import Link from "next/link";
import { GiftIcon } from "@/components/GiftIcon";

// Enough bulbs to span a 3000px-wide screen at the 48px wire period; the row
// clips anything past the viewport edge.
const BULB_COUNT = 64;

/**
 * Full-width Christmas band shown above the home hero during the gift season
 * (see lib/holiday.ts). Pure CSS decoration — string lights, drifting snow and
 * a snow-capped lower edge — with no client JavaScript. All motion stops under
 * prefers-reduced-motion.
 */
export function HolidayBanner() {
  return (
    <aside className="giftBanner" aria-label="Christmas reading gift">
      <div className="giftLights" aria-hidden="true">
        {Array.from({ length: BULB_COUNT }, (_, i) => (
          <span className="giftBulb" key={i} />
        ))}
      </div>
      <div className="giftSnow" aria-hidden="true" />

      <div className="giftBannerInner">
        <GiftIcon size={46} className="giftBannerIcon" />
        <div className="giftBannerText">
          <p className="giftBannerTitle">A Christmas gift for you</p>
          <p className="giftBannerSub">
            Read <em>The Probationers</em> free this Christmas. A snowbound
            mystery for the long winter nights.
          </p>
        </div>
        <Link className="giftBannerCta" href="/arc">
          Claim your free copy
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </aside>
  );
}
