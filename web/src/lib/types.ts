export type Status = "known" | "proposed" | "unknown";

export interface SignatureInfo {
  group: string;
  plain: string;
  status: Status;
  page: string;
}

export interface Cohort {
  project: string;
  type: "lung" | "melanoma" | "colorectal";
  label: string;
  n: number;
}

export interface Tumour {
  id: string;
  /** index into Gallery.cohorts */
  c: number;
  /** SNVs used in the 96-channel profile */
  n: number;
  /** reconstruction cosine of the stored fit */
  cos: number;
  /** signature -> fraction of attributed mutations (non-zero entries only) */
  f: Record<string, number>;
  /** the 96-channel counts, in Gallery.channels order */
  s: number[];
  /** "smoker" | "never" | "MSI" | "MSS" | "" */
  tag: string;
  type: string;
}

export interface Gallery {
  channels: string[];
  cohorts: Cohort[];
  groups: Record<string, { label: string; sentence: string }>;
  groupOrder: string[];
  signatures: Record<string, SignatureInfo>;
  validation: {
    lung: Effect;
    crc: Effect;
    mel: { n: number; median: number };
  };
  tumours: Tumour[];
}

export interface Effect {
  n1: number;
  n2: number;
  median1: number;
  median2: number;
  effect: number;
  ci_low: number;
  ci_high: number;
  p: number;
}
