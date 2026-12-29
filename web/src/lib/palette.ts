/** The six kinds of single-letter change, in the usual order. */
export const SUB_ORDER = ["C>A", "C>G", "C>T", "T>A", "T>C", "T>G"] as const;

export const STATUS_LABEL: Record<string, string> = {
  known: "cause well supported",
  proposed: "cause only proposed",
  unknown: "cause unknown",
};
