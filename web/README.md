# Cancer Fingerprints web app

A plain-English explorer for the mutational-signature results in this repository, built with
Next.js. It is for education and research only.

**What it shows.** 1,903 real TCGA tumours (lung, skin melanoma, colorectal) with their
precomputed signature results, each drawn as a 96-channel mutation profile and explained in
plain, hedged English ("consistent with", never "caused by"), plus the three validation checks.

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
npm test           # 58 tests, including parity with the Python report and the prism optics
npm run build
```

## The prism hero

The top of the page is a real-time 3D glass prism that splits a white beam into a rainbow, a picture
of what the method does (one mutation profile split into its likely causes). The light is 2D ray
tracing with real refraction and dispersion (`src/components/prism/optics.ts`, unit tested); the glass
is three.js (`src/components/prism/glass.ts`). The design is modelled on the prism background in
[vercel-labs/vgpu](https://github.com/vercel-labs/vgpu) (MIT License, Copyright (c) Vercel, Inc.).
Without WebGL2 it falls back to a flat 2D drawing; with "reduce motion" switched on it only moves
when you move the mouse.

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
