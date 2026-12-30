**After correcting for the detector's uneven sky coverage and choosing suitable scales and energy cuts, DBSCAN and kNN find a simulated Centaurus-like hotspot in 96% to 97% of skies, level with the physicists' own circle scan (97%). The original DBSCAN finds 30%.**

# Ultra High Energy: is the cosmic-ray sky anisotropic?

At which energies and angular scales is the cosmic-ray sky uneven, and which data mining methods can detect it?

**[See the findings site](https://asmabintriyaz.github.io/uhecr-anisotropy-project/)** · **[Read the paper (PDF, 6 pages)](paper/uhecr-anisotropy-paper.pdf)**

## How to run

```bash
git clone https://github.com/asmabintriyaz/uhecr-anisotropy-project.git
cd uhecr-anisotropy-project
python -m venv .venv
# Windows: .venv\Scripts\activate      macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python data/download.py      # fetches the event file from Zenodo
python -m pytest             # checks the helpers
```

Then run the notebooks in order: `01_eda`, `02_preprocessing`, `03_modelling`, `04_evaluation`, `05_ablation`. Before `04_evaluation`, run this once to score the simulated skies (about 30 minutes on a laptop):

```bash
python scripts/run_simulations.py
```

`05_ablation` scores its own skies the first time it runs, which takes about 45 minutes. After that it uses the saved results.

`06_dipole_data` starts Layer 2 and needs a second event file:

```bash
python data/download.py --dipole      # fetches the 32,187 events from Auger's public data page
```

`07_dipole_modelling` comes next. The first time, it scores 1,000 empty skies with each of the three searches, and kNN alone takes about 11 minutes. After that it uses the saved results.

Before `08_dipole_evaluation`, run this once to score another 6,400 simulated skies (about 2 hours on a laptop). It can be stopped and started again:

```bash
python scripts/run_dipole_simulations.py
```

## Results

### Layer 1: the hotspot

![Share of planted hotspots detected by each method](reports/figures/detection_power.png)

| Method | Corrected p-value, real sky | Detects a Centaurus-like hotspot (90 events, 15° spread) |
|---|---|---|
| Corrected kNN | 0.011 | 95.8% |
| Corrected DBSCAN | 0.019 | 97.0% |
| Corrected HDBSCAN | 0.033 | 84.1% |
| Team DBSCAN (baseline) | 0.035 | 30.4% |
| Circle scan (Auger's method) | 0.039 | 96.9% |

The last column comes from 1,000 new simulated skies, fixed in the analysis plan before they were run. An earlier set of 100 skies gave 96, 97, 80, 41 and 96 in the same order. The 41 looked high next to the team's own tests, which is why the case was retested.

- With no position given to it, the circle scan's strongest circle is 2.5° from Centaurus A.
- The baseline's best cluster is centred 36° from Centaurus A, near the south celestial pole, where the detector looks longest. Its p-value also depends on how the empty skies are simulated: 0.035 with skies built from detector geometry, 0.154 with skies smoothed from the data.
- The detector's coverage alone creates a false 32% excess of close event pairs.

This recovers a published excess from the same data. It is not a discovery, the five p-values are not independent, and none of this identifies Centaurus A as the source.

### Layer 2: the dipole

![Share of hidden dipoles detected by each method, for five dipole strengths](reports/figures/dipole_power.png)

The same three searches, without energy cuts, on the 6.5% dipole that Auger published in 2017. "As built" keeps the hotspot sizes from Layer 1. "Widened" lets each search look at a much larger part of the sky.

| Method | Corrected p-value, real sky | Detects a 6.5% dipole (1,000 simulated skies) |
|---|---|---|
| Circle scan, as built | 0.101 | 55.7% |
| Circle scan, widened | 0.001 | 99.9% |
| Corrected DBSCAN, as built | 0.003 | 93.2% |
| Corrected DBSCAN, widened | 0.001 | 99.8% |
| Corrected kNN, as built | 0.036 | 66.1% |
| Corrected kNN, widened | 0.002 | 99.7% |

- With only 2,635 events, as in Layer 1, no search detects this dipole in more than 20% of skies.
- A detection only means that the sky is uneven. The searches don't measure the dipole's strength or locate its direction.
- The real sky was searched by mistake before the last changes to the plan were public. `ANALYSIS_PLAN.md` says what was and wasn't public by then.

This dipole was already known, so this is a test of the methods and not a discovery.

## About this project

This project began as a group project for DSAI 4102 Applied Data Mining at the University of Doha for Science and Technology (Fall 2026), by Arlene Riona Devasahayarajan, Syeda Maymona Mustafa, Asma Riyaz and Rizan Mohammed. The [team version](https://github.com/Maymona-M/dsai4102-uhecr-anisotropy) searched for clusters at 10° to 30° and found none that were statistically significant.

I am rebuilding it on my own to practise the methods we learned in class and to ask a larger question. The Pierre Auger Collaboration has reported an excess of events around Centaurus A in the same dataset, so I first test why the team's methods did not detect it. The project then extends to other signals and datasets.

| Layer | Question | Data | Status |
|---|---|---|---|
| 1. Hotspot | Which methods detect the Centaurus excess? | Auger, E ≥ 32 EeV, 2,635 events | Complete |
| 2. Dipole | Can they detect a broad, faint pattern? | Auger, E ≥ 8 EeV, 32,187 events | In progress |
| 3. North | Can they recover the Telescope Array hotspot? | Telescope Array, E > 57 EeV, 72 events | Planned |
| 4. Learned detector | Does a neural network trained on simulated skies do better? | Simulations | Planned |
| 5. Full sky | What does a combined map look like? | Auger and Telescope Array | Planned, exploratory |

## Data

**Layer 1:** 2,635 cosmic rays with energy of 32 EeV or more, recorded by the Pierre Auger Observatory from 2004 to 2020.

- Paper: The Pierre Auger Collaboration, *Astrophys. J.* 935, 170 (2022), [doi:10.3847/1538-4357/ac7d4e](https://doi.org/10.3847/1538-4357/ac7d4e)
- Data: [doi:10.5281/zenodo.6759610](https://doi.org/10.5281/zenodo.6759610)

**Layer 2:** 32,187 cosmic rays with energy of 8 EeV or more, recorded by the same observatory from 2004 to 2016.

- Paper: The Pierre Auger Collaboration, *Science* 357, 1266 (2017), [doi:10.1126/science.aan4338](https://doi.org/10.1126/science.aan4338)
- Data: [Auger's data page](https://www.auger.org/science/public-data/data-and-tables)

**Planned:**

- North: R. U. Abbasi et al. (Telescope Array), *Astrophys. J. Lett.* 790, L21 (2014), [arXiv:1404.5890](https://arxiv.org/abs/1404.5890)

No data is stored in this repository. See `data/README.md` for the licence.

## Layout

```
data/               download script; the data itself is not committed
notebooks/          the analysis, in order
scripts/            settings check and simulated-sky scoring
src/                loading, sphere geometry, simulation, search methods, plotting
tests/              checks on the helpers
reports/figures/    figures for the paper and the findings site
docs/               the findings site
paper/              the paper as a PDF
ANALYSIS_PLAN.md    choices for the real-sky searches, and any changes to them
```

## Acknowledgements

The code in this repository is written from scratch, with the team version as the baseline. Claude, an AI assistant made by Anthropic, was used throughout. It wrote the shared Python source files, most of the scripts, most of the explanations in the notebooks and the findings site in `docs/`. I wrote the analysis in notebooks 01, 02 and 05 with its guidance, and rewrote notebooks 03 and 04 starting from its versions. In notebook 06, I wrote the analysis code from Claude's hints and starter cells, and Claude wrote the text and the last check. Notebook 07 was made in the same way: I wrote the analysis code, and Claude wrote most of the text, the maps and the table that compares the searches. Another AI assistant helped with some of the text in notebook 07. In notebook 08, I wrote the analysis code from Claude's hints and starter cells, except in Step 2, which Claude completed. The predictions there are the ones I gave Claude in our chat before the searches were run on any sky with a dipole, as recorded in `ANALYSIS_PLAN.md`. Claude also wrote the text, partly from my answers, and the figures.

This project uses public data from the Pierre Auger Collaboration and is not affiliated with it.

## Licence

Code: MIT (`LICENSE`). The data keeps its own licence.