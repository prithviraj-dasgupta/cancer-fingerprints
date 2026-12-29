import { bowelDots, lungDots, melanomaDots } from "@/lib/findings";
import type { Gallery } from "@/lib/types";
import { CAUSES } from "@/lib/causes";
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
    <div className="findings">
      <Card
        title="Smokers' tumours carry more of the tobacco pattern"
        plot={
          <StripPlot
            dots={lung.dots}
            rows={["Smokers\n(n=" + v.lung.n1 + ")", "Never smoked\n(n=" + v.lung.n2 + ")"]}
            colours={[CAUSES.tobacco.colour, CAUSES.apobec.colour]}
            label="Each dot is a lung adenocarcinoma. Smokers' tumours sit further right, showing a larger tobacco share."
          />
        }
        axis="Share of mutations matching the tobacco pattern (SBS4)"
      >
        <p>
          Median {pc(v.lung.median1)} in smokers against {pc(v.lung.median2)} in never-smokers. Pick one of each at
          random and the smoker has the higher tobacco share about {pc(v.lung.effect)} of the time (AUC{" "}
          {auc(v.lung.effect)}, 95% CI {auc(v.lung.ci_low)} to {auc(v.lung.ci_high)}).
        </p>
        <p>
          Not clean-cut: {lung.neverHigh} of {lung.neverN} never-smokers also show a tobacco share above 25%. Possible
          reasons are wrong smoking records, second-hand smoke or look-alike patterns. This analysis cannot tell them
          apart.
        </p>
      </Card>

      <Card
        title="Sunlight dominates almost every melanoma"
        plot={
          <StripPlot
            dots={mel}
            rows={["Melanomas\n(n=" + v.mel.n + ")"]}
            colours={[CAUSES.uv.colour]}
            label="Each dot is a melanoma. Almost all sit far to the right, showing a large UV share."
          />
        }
        axis="Share of mutations matching the UV-light patterns (SBS7a to d)"
      >
        <p>
          The UV patterns explain a median {pc(v.mel.median)} of the mutations, and more than half of them in{" "}
          {mel.length - melLow} of {mel.length} tumours.
        </p>
        <p>
          Most of these samples come from metastases, and {melLow} tumours sit at or below 50% UV. They are shown, not
          hidden.
        </p>
      </Card>

      <Card
        title="A broken spell-checker leaves its own pattern"
        plot={
          <StripPlot
            dots={bowel}
            rows={["Repair defect\n(MSI, n=" + v.crc.n1 + ")", "Repair intact\n(MSS, n=" + v.crc.n2 + ")"]}
            colours={[CAUSES.mmr.colour, CAUSES.background.colour]}
            label="Each dot is a colon or rectal tumour. Repair-defect tumours sit far to the right."
          />
        }
        axis="Share of mutations matching mismatch-repair patterns (SBS6, 14, 15, 20, 26, 44)"
      >
        <p>
          Median {pc(v.crc.median1)} in MSI tumours against {pc(v.crc.median2)} in MSS (AUC {auc(v.crc.effect)}, 95% CI{" "}
          {auc(v.crc.ci_low)} to {auc(v.crc.ci_high)}).
        </p>
        <p>
          MSS tumours are not at zero. Low values there are consistent with look-alike patterns and fitting noise, not
          true repair defects. MSI status is a bioinformatic call, not a clinical test.
        </p>
      </Card>
    </div>
  );
}

function Card({
  title,
  plot,
  axis,
  children,
}: {
  title: string;
  plot: React.ReactNode;
  axis: string;
  children: React.ReactNode;
}) {
  return (
    <section className="finding">
      <h3>{title}</h3>
      <div className="finding-plot">
        {plot}
        <p className="quiet">{axis}</p>
      </div>
      <div className="finding-words">{children}</div>
    </section>
  );
}
