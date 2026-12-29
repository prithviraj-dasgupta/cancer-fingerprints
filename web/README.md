# Cancer Fingerprints web app

A plain-English explorer for the mutational-signature results in this repository, built with
Next.js. It is for education and research only.

**What it shows.** The home page is written for people with no science background. You damage some
DNA (smoke, sunlight, getting older) and see which letters change, match four real tumours to their
likely cause by eye, compare smokers with never-smokers, then look through 1,641 real TCGA tumours.
Wording is always hedged ("matches", never "caused by"). `/how` has the method, the three
validation checks, the limits and what on the home page is a drawing.

**What it deliberately does not do.** It cannot analyse an uploaded tumour, and it contains **no
COSMIC signature matrix**. COSMIC's terms do not allow its data on a free public site
(docs/decisions.md D1, D10). The page ships only results that are already public in this repo
(`results/tables/`) plus the 96-channel counts built from open-access TCGA files. `summary.test.ts`
fails if a reference matrix is ever added to the gallery file.

## Run it

```bash
cd web
npm ci
npm run dev        # http://localhost:3000
npm test           # includes parity with the Python report
npm run build
```

## The fingerprint

The fingerprint is drawn from about 1,000 DNA letters on a canvas (`src/components/Print.tsx`). Its
ridges come from `scripts/make_print.py`, a standard ridge-direction model, and are not data. The
colours are: each one covers exactly that cause's share of the letters (`paint` in
`src/lib/damage.ts`, unit tested).

The damage buttons and the game's suspects use average patterns of clear-cut TCGA tumours, computed
from the gallery at build time (`src/lib/references.ts`), not COSMIC's reference signatures.
`damage.test.ts` checks that the simulated swaps match the text on the page and that every puzzle
has one clearly best answer.

## The tour

On a first visit, `src/components/Tour.tsx` asks for one tap at a time (damage, compare, match a tumour).
On a phone its card moves above the print for the compare step and offers "Next tumour" itself at the end.
It never blocks the page, can be skipped or replayed, and does not start for a shared `/?t=` link. "Seen"
is one flag in the visitor's own browser; there are no accounts.

## Challenge a friend

The end of the game shares a link such as `/?beat=3`. The score is only in the link: nothing is stored.

## Rebuild the data

`public/gallery.json` and the test fixtures come from the Python side, so the web app and
`fingerprints.explain` cannot drift apart:

```bash
uv run python web/scripts/export_gallery.py     # needs data/processed from build_profiles.py
```

The tests check that every headline, group share and unknown-cause share in the browser code
equals what `fingerprints.explain.build_report` gives for 41 tumours, and that the numbers quoted
on the page (for example 11 of 33 never-smokers above 25% tobacco) are recomputed from the data.

## Deploy

Import the repository into Vercel with **Root Directory = `web`**. Pushes to `main` deploy
automatically.
