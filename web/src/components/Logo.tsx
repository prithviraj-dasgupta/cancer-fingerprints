/** A stylised fingerprint: concentric broken arcs, in the current text colour. */
export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    >
      <path d="M5 17a11 11 0 0 1 22 0" />
      <path d="M9 19a7 7 0 0 1 14 0v3" />
      <path d="M13 21a3 3 0 0 1 6 0v5" />
      <path d="M5 21v2M27 21v1" />
    </svg>
  );
}
