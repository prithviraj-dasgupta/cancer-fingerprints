import { bowelDots, lungDots, melanomaDots } from "@/lib/findings";
import type { Gallery } from "@/lib/types";
import { GROUP_COLOURS } from "@/lib/palette";
import { Odometer } from "./Motion";
import { StripPlot } from "./StripPlot";

const pc = (x: number) => `${Math.round(100 * x)}%`;
const auc = (x: number) => x.toFixed(2);

export default function Findings({ g }: { g: Gallery }) {
  const lung = lungDots(g);
  const mel = melanomaDots(g);
  const bowel = bowelDots(g);
  const melLow = mel.filter((d) => d.x <= 0.5).length;
  const v = g.validation;
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-3">
      <Card
        kicker="Lung cancer"
        title="Smokers' tumours carry more of the tobacco pattern"
        plot={
          <StripPlot
            dots={lung.dots}
            rows={["Smokers\n(n=" + v.lung.n1 + ")", "Never smoked\n(n=" + v.lung.n2 + ")"]}
            colours={[GROUP_COLOURS.tobacco, GROUP_COLOURS.apobec]}
            label="Each dot is a lung adenocarcinoma. Smokers' tumours sit further right, showing a larger tobacco share."
          />
        }
        axis="Share of mutations matching the tobacco pattern (SBS4)"
      >
        <p>
          Median <Odometer value={pc(v.lung.median1)} /> in smokers against <Odometer value={pc(v.lung.median2)} /> in never-smokers. Pick one of each at
          random and the smoker has the higher tobacco share about {pc(v.lung.effect)} of the time (AUC{" "}
          <Odometer value={auc(v.lung.effect)} />, 95% CI {auc(v.lung.ci_low)} to {auc(v.lung.ci_high)}).
        </p>
        <p className="mt-3 text-muted">
          Not clean-cut: {lung.neverHigh} of {lung.neverN} never-smokers also show a tobacco share above 25%.
          Possible reasons are wrong smoking records, second-hand smoke or look-alike patterns. This analysis
          cannot tell them apart.
        </p>
      </Card>

      <Card
        kicker="Skin melanoma"
        title="Sunlight dominates almost every melanoma"
        plot={
          <StripPlot
            dots={mel}
            rows={["Melanomas\n(n=" + v.mel.n + ")"]}
            colours={[GROUP_COLOURS.uv]}
            label="Each dot is a melanoma. Almost all sit far to the right, showing a large UV share."
          />
        }
        axis="Share of mutations matching the UV-light patterns (SBS7a to d)"
      >
        <p>
          The UV patterns explain a median <Odometer value={pc(v.mel.median)} /> of the mutations, and more than half of them in{" "}
          {mel.length - melLow} of {mel.length} tumours.
        </p>
        <p className="mt-3 text-muted">
          Most of these samples come from metastases, and {melLow} tumours sit at or below 50% UV. They are shown,
          not hidden.
        </p>
      </Card>

      <Card
        kicker="Bowel cancer"
        title="A broken spell-checker leaves its own pattern"
        plot={
          <StripPlot
            dots={bowel}
            rows={["Repair defect\n(MSI, n=" + v.crc.n1 + ")", "Repair intact\n(MSS, n=" + v.crc.n2 + ")"]}
            colours={[GROUP_COLOURS.mmr, GROUP_COLOURS.background]}
            label="Each dot is a colon or rectal tumour. Repair-defect tumours sit far to the right."
          />
        }
        axis="Share of mutations matching mismatch-repair patterns (SBS6, 14, 15, 20, 26, 44)"
      >
        <p>
          Median <Odometer value={pc(v.crc.median1)} /> in MSI tumours against <Odometer value={pc(v.crc.median2)} /> in MSS (AUC <Odometer value={auc(v.crc.effect)} />,
          95% CI {auc(v.crc.ci_low)} to {auc(v.crc.ci_high)}).
        </p>
        <p className="mt-3 text-muted">
          MSS tumours are not at zero. Low values there are consistent with look-alike patterns and fitting noise,
          not true repair defects. MSI status is a bioinformatic call, not a clinical test.
        </p>
      </Card>
    </div>
  );
}

function Card({
  kicker,
  title,
  plot,
  axis,
  children,
}: {
  kicker: string;
  title: string;
  plot: React.ReactNode;
  axis: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col rounded-2xl border border-line bg-surface p-5">
      <p className="text-sm font-semibold tracking-wide text-dim uppercase">{kicker}</p>
      <h3 className="mt-1 text-xl leading-snug font-bold tracking-tight">{title}</h3>
      <div className="mt-4">{plot}</div>
      <p className="mt-1 text-xs text-muted">{axis}</p>
      <div className="mt-4 text-sm leading-relaxed">{children}</div>
    </section>
  );
}
