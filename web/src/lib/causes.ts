/**
 * Everyday names for each group of mutation patterns. The scientific labels stay in gallery.json and are
 * shown in the details panel and on the science page. Hedged on purpose: a pattern "matches" a cause.
 */
export interface Cause {
  /** as a heading or a row label */
  name: string;
  /** inside a sentence: "Mostly matches ..." */
  inline: string;
  colour: string;
  says: string;
}

export const CAUSES: Record<string, Cause> = {
  tobacco: {
    name: "Tobacco smoke",
    inline: "tobacco smoke",
    colour: "#d93a1e",
    says: "Chemicals in tobacco smoke stick to DNA and cause a typical set of copying mistakes. Finding the pattern doesn't prove that this person smoked.",
  },
  uv: {
    name: "Sunlight",
    inline: "sunlight",
    colour: "#e08600",
    says: "The UV rays in sunlight fuse neighbouring DNA letters together. The repair often leaves a T where there was a C.",
  },
  apobec: {
    name: "Virus-fighting enzymes",
    inline: "the body's own virus-fighting enzymes",
    colour: "#0b9c82",
    says: "Our cells make enzymes that attack viruses by changing their DNA. Sometimes they change ours by mistake.",
  },
  mmr: {
    name: "Broken DNA repair",
    inline: "broken DNA repair",
    colour: "#2a62e8",
    says: "Cells have a spell-checker that fixes copying mistakes. When it stops working, small mistakes pile up.",
  },
  pole: {
    name: "Faulty DNA copying",
    inline: "faulty DNA copying",
    colour: "#a8329a",
    says: "The machine that copies DNA also proofreads its own work. When the proofreading fails, mistakes pile up very fast.",
  },
  ros: {
    name: "Oxygen damage (unproven)",
    inline: "oxygen damage (a theory)",
    colour: "#6f7d14",
    says: "Normal cell chemistry makes reactive oxygen, which can damage DNA. Scientists suspect it causes this pattern but haven't proven it.",
  },
  background: {
    name: "Ageing and unexplained",
    inline: "ageing or unexplained causes",
    colour: "#7650d4",
    says: "Everyone's cells pick up small mistakes over a lifetime. Part of this is ordinary ageing. Part of it has no known cause.",
  },
  unknown_other: {
    name: "Not known yet",
    inline: "a pattern nobody can explain yet",
    colour: "#4a4f59",
    says: "Scientists have seen this pattern before but don't know what causes it.",
  },
};

export const causeOf = (key: string): Cause => CAUSES[key] ?? CAUSES.unknown_other;

/** The result in one short line. The exact shares are listed beside it. */
export function verdict(groups: [string, number][]): string {
  const [first, second] = groups;
  if (first[1] >= 0.5) return `Mostly matches ${causeOf(first[0]).inline}.`;
  if (second && first[1] - second[1] < 0.1)
    return `A mix, led by ${causeOf(first[0]).inline}, then ${causeOf(second[0]).inline}.`;
  return `A mix. The biggest part matches ${causeOf(first[0]).inline}.`;
}
