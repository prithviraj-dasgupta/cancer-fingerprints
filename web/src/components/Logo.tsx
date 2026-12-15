/** A stylised fingerprint: concentric broken arcs. `mono` draws it in the current text colour. */
export function Logo({ size = 24, mono = false }: { size?: number; mono?: boolean }) {
  const a = mono ? "currentColor" : "var(--haem)";
  const b = mono ? "currentColor" : "var(--eosin)";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden fill="none" strokeLinecap="round">
      <path d="M5 17a11 11 0 0 1 22 0" stroke={a} strokeWidth="2.4" />
      <path d="M9 19a7 7 0 0 1 14 0v3" stroke={b} strokeWidth="2.4" />
      <path d="M13 21a3 3 0 0 1 6 0v5" stroke={a} strokeWidth="2.4" />
      <path d="M5 21v2M27 21v1" stroke={b} strokeWidth="2.4" />
    </svg>
  );
}
