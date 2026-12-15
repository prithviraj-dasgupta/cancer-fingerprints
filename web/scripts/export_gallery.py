"""Export the precomputed gallery for the web app.

Reads only results already in this repo (results/tables/*) plus the SBS96 count matrices from
data/processed (gitignored; rebuild with scripts/build_profiles.py or pass --processed).
It does NOT read or write any COSMIC signature matrix: the web app never contains one (D1).

    uv run python web/scripts/export_gallery.py [--processed data/processed]

Writes web/public/gallery.json and web/src/lib/__fixtures__/report_parity.json.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
from fingerprints import explain  # noqa: E402

TABLES = ROOT / "results" / "tables"
COHORTS = [
    ("TCGA-LUAD", "lung", "Lung adenocarcinoma"),
    ("TCGA-LUSC", "lung", "Lung squamous cell carcinoma"),
    ("TCGA-SKCM", "melanoma", "Skin melanoma"),
    ("TCGA-COAD", "colorectal", "Colon cancer"),
    ("TCGA-READ", "colorectal", "Rectal cancer"),
]


def tag_for(project: str, row: pd.Series) -> str:
    if project in ("TCGA-LUAD", "TCGA-LUSC"):
        g = str(row.get("smoking_primary_group") or "")
        lab = str(row.get("smoking_label") or "")
        if g == "smoker":
            return "smoker"
        if lab.startswith("lifelong"):
            return "never"
        return ""
    if project in ("TCGA-COAD", "TCGA-READ"):
        s = str(row.get("msi_status") or "")
        return s if s in ("MSI", "MSS") else ""
    return ""


def val(analysis_file: str, **eq) -> dict:
    df = pd.read_csv(TABLES / analysis_file, sep="\t")
    for k, v in eq.items():
        df = df[df[k] == v]
    return df.iloc[0].to_dict()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--processed", default=str(ROOT / "data" / "processed"))
    args = ap.parse_args()
    processed = Path(args.processed)
    aet = explain.load_aetiology()
    sigs = aet["signatures"]
    channels: list[str] | None = None
    tumours = []
    for ci, (proj, _ctype, _label) in enumerate(COHORTS):
        fr = pd.read_csv(TABLES / f"exposures_{proj}_fractions.tsv", sep="\t", index_col=0)
        qc = pd.read_csv(TABLES / f"fit_qc_{proj}.tsv", sep="\t", index_col=0)
        clin = pd.read_csv(TABLES / f"clinical_{proj}.tsv", sep="\t", dtype=str).set_index(
            "barcode"
        )
        mat = pd.read_csv(processed / f"sbs96_{proj}.tsv", sep="\t", index_col=0)
        channels = channels or list(mat.index)
        assert list(mat.index) == channels
        for barcode, f in fr.iterrows():
            c = clin.loc[barcode]
            counts = mat[barcode].astype(int)
            n = int(qc.loc[barcode, "observed_snvs"])
            assert int(counts.sum()) == n, (barcode, counts.sum(), n)
            fd = {s: round(float(v), 4) for s, v in f.items() if v > 0}
            tumours.append(
                {
                    "id": str(c["case_submitter_id"]),
                    "c": ci,
                    "n": n,
                    "cos": round(float(qc.loc[barcode, "cosine"]), 3),
                    "f": fd,
                    "s": [int(x) for x in counts],
                    "tag": tag_for(proj, c),
                    "type": str(c["sample_type_label"]),
                }
            )
    lung = val("validation_lung_sbs4.tsv", analysis="lung_sbs4_primary_contrast")
    crc = val(
        "validation_colorectal_mmr.tsv", analysis="colorectal_mmr_msi_vs_mss", label="primary"
    )
    mel_df = pd.read_csv(TABLES / "validation_melanoma_uv.tsv", sep="\t")
    mel = (
        mel_df[mel_df.comparison.str.startswith("summed SBS7a-d") & (mel_df.label == "primary")]
        .iloc[0]
        .to_dict()
    )
    out = {
        "channels": channels,
        "cohorts": [
            {"project": p, "type": t, "label": lb, "n": sum(1 for x in tumours if x["c"] == i)}
            for i, (p, t, lb) in enumerate(COHORTS)
        ],
        "groups": {
            g: {"label": v["label"], "sentence": " ".join(v["sentence"].split())}
            for g, v in aet["groups"].items()
        },
        "groupOrder": aet["group_order"],
        "signatures": {
            s: {
                "group": v["group"],
                "plain": v["plain_english"],
                "status": v["status"],
                "page": v["cosmic_page"],
            }
            for s, v in sigs.items()
        },
        "validation": {
            "lung": {
                k: lung[k]
                for k in ("n1", "n2", "median1", "median2", "effect", "ci_low", "ci_high", "p")
            },
            "crc": {
                k: crc[k]
                for k in ("n1", "n2", "median1", "median2", "effect", "ci_low", "ci_high", "p")
            },
            "mel": {"n": int(mel["n1"]), "median": float(mel["median1"])},
        },
        "tumours": tumours,
    }
    pub = ROOT / "web" / "public"
    pub.mkdir(parents=True, exist_ok=True)
    (pub / "gallery.json").write_text(
        json.dumps(out, separators=(",", ":"), default=float, allow_nan=False)
    )
    # parity fixtures: python report for a spread of tumours
    fx = []
    step = max(1, len(tumours) // 40)
    for t in tumours[::step]:
        proj, ctype, _ = COHORTS[t["c"]]
        rep = explain.build_report(
            pd.Series(t["f"]), t["n"], ctype, sample_id=t["id"], cosine=t["cos"], aetiology=aet
        )
        fx.append(
            {
                "f": t["f"],
                "n": t["n"],
                "cos": t["cos"],
                "headline": rep.headline,
                "groups": {g: float(v) for g, v in rep.group_fractions.items()},
                "unknown": rep.unknown_fraction,
                "lowConfidence": rep.low_confidence,
            }
        )
    fxd = ROOT / "web" / "src" / "lib" / "__fixtures__"
    fxd.mkdir(parents=True, exist_ok=True)
    (fxd / "report_parity.json").write_text(json.dumps(fx, indent=1))
    print(
        f"{len(tumours)} tumours; gallery {(pub / 'gallery.json').stat().st_size / 1e3:.0f} KB;"
        f" {len(fx)} fixtures"
    )


if __name__ == "__main__":
    main()
