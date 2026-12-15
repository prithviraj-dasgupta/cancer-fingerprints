export const GROUP_COLOURS: Record<string, string> = {
  tobacco: "#c98d55",
  uv: "#f2b630",
  apobec: "#3fc2b1",
  mmr: "#9d99ff",
  pole: "#c08af5",
  ros: "#f0709e",
  background: "#8e8c99",
  unknown_other: "#5d5c66",
};

/** Colours for the six substitution types, in the usual order. */
export const SUB_COLOURS: Record<string, string> = {
  "C>A": "#45a8ec",
  "C>G": "#d6d6db",
  "C>T": "#ef5a5a",
  "T>A": "#8d8a99",
  "T>C": "#7cc46e",
  "T>G": "#f2a7c9",
};
export const SUB_ORDER = ["C>A", "C>G", "C>T", "T>A", "T>C", "T>G"] as const;

export const STATUS_LABEL: Record<string, string> = {
  known: "cause well supported",
  proposed: "cause only proposed",
  unknown: "cause unknown",
};
