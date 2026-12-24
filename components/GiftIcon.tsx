type GiftIconProps = {
  size?: number;
  className?: string;
};

/** Wrapped gift box with a bow, drawn in the site's wine and amber tokens. */
export function GiftIcon({ size = 20, className }: GiftIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {/* bow */}
      <path
        d="M24 14c-3-6-11-8-12-3-1 4 6 4 12 3Z"
        fill="#d4a84b"
        stroke="#8a6a24"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M24 14c3-6 11-8 12-3 1 4-6 4-12 3Z"
        fill="#d4a84b"
        stroke="#8a6a24"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* lid */}
      <rect x="7" y="14" width="34" height="8" rx="1.5" fill="#7a3a48" />
      {/* box */}
      <rect x="9" y="22" width="30" height="20" rx="1.5" fill="#5f2f3a" />
      {/* ribbon */}
      <rect x="21.5" y="14" width="5" height="28" fill="#d4a84b" />
      <rect x="7" y="21" width="34" height="2" fill="rgba(0,0,0,0.18)" />
    </svg>
  );
}
