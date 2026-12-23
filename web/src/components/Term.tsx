import { useId, type ReactNode } from "react";

/*
 * Plain-English definitions for jargon. Tap or click the term and a small card opens. It uses the
 * browser's own popover, so Escape, tapping outside and screen-reader focus work with no script.
 */
export const DEFINITIONS = {
  cosmic:
    "COSMIC is a public catalogue of the mutation patterns that researchers have linked to specific processes. It is the reference set every tumour here is compared with.",
  fit: "How closely the mix of known patterns rebuilds this tumour's own mutation pattern, on a scale from 0 to 1 (a cosine similarity). 1 would be a perfect rebuild; we flag anything under 0.90.",
  exome:
    "Only the protein-coding parts of the genes were sequenced, not the whole genome. Patterns are compared on that same part of the DNA.",
} as const;

export function Term({ def, children }: { def: keyof typeof DEFINITIONS; children: ReactNode }) {
  const id = useId();
  return (
    <>
      <button type="button" popoverTarget={id} className="term">
        {children}
      </button>
      <span id={id} popover="auto" role="note" className="term-pop">
        <strong className="mb-1 block text-ink">{children}</strong>
        {DEFINITIONS[def]}
      </span>
    </>
  );
}
