import { SUB_ORDER } from "./palette";

/**
 * Indices that put channel labels like "A[C>T]G" into spectrum-plot order: six blocks of 16 by letter
 * change (SUB_ORDER), each block 5' base then 3' base. The gallery stores them in COSMIC file order
 * (5' base first), which would scatter every colour across the chart. Same as SBS96_PLOT_ORDER in
 * src/fingerprints/profile.py.
 */
export function plotOrder(channels: string[]): number[] {
  const block = (ch: string) => SUB_ORDER.findIndex((s) => s === ch.slice(2, 5));
  return channels
    .map((_, i) => i)
    .sort((a, b) => block(channels[a]) - block(channels[b]) || (channels[a] < channels[b] ? -1 : 1));
}
