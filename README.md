**First finding: the detector's uneven sky coverage alone creates a false 32% excess of close event pairs. The main result is not available yet.**

# Ultra High Energy: is the cosmic-ray sky anisotropic?

At which energies and angular scales is the cosmic-ray sky uneven, and which data mining methods can detect it?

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

Then run the notebooks in order: `01_eda`, `02_preprocessing`, `03_modelling`, `04_evaluation`. Only `01_eda` is complete so far.

## About this project

This project began as a group project for DSAI 4102 Applied Data Mining at the University of Doha for Science and Technology (Fall 2026), by Arlene Riona Devasahayarajan, Syeda Maymona Mustafa, Asma Riyaz and Rizan Mohammed. The [team version](https://github.com/Maymona-M/dsai4102-uhecr-anisotropy) searched for clusters at 10° to 30° and found none that were statistically significant.

I am rebuilding it on my own to practise the methods we learned in class and to ask a larger question. The Pierre Auger Collaboration has reported an excess of events around Centaurus A in the same dataset, so I first test why the team's methods did not detect it. The project then extends to other signals and datasets.

| Layer | Question | Data | Status |
|---|---|---|---|
| 1. Hotspot | Which methods detect the Centaurus excess? | Auger, E ≥ 32 EeV, 2,635 events | In progress |
| 2. Dipole | Can they detect a broad, faint pattern? | Auger, E ≥ 8 EeV, about 30,000 events | Planned |
| 3. North | Can they recover the Telescope Array hotspot? | Telescope Array, E > 57 EeV, 72 events | Planned |
| 4. Learned detector | Does a neural network trained on simulated skies do better? | Simulations | Planned |
| 5. Full sky | What does a combined map look like? | Auger and Telescope Array | Planned, exploratory |

## Data

**In use:** 2,635 cosmic rays with energy of 32 EeV or more, recorded by the Pierre Auger Observatory from 2004 to 2020.

- Paper: The Pierre Auger Collaboration, *Astrophys. J.* 935, 170 (2022), [doi:10.3847/1538-4357/ac7d4e](https://doi.org/10.3847/1538-4357/ac7d4e)
- Data: [doi:10.5281/zenodo.6759610](https://doi.org/10.5281/zenodo.6759610)

**Planned:**

- Dipole: The Pierre Auger Collaboration, *Science* 357, 1266 (2017), [doi:10.1126/science.aan4338](https://doi.org/10.1126/science.aan4338), with the event list on [Auger's data page](https://www.auger.org/science/public-data/data-and-tables)
- North: R. U. Abbasi et al. (Telescope Array), *Astrophys. J. Lett.* 790, L21 (2014), [arXiv:1404.5890](https://arxiv.org/abs/1404.5890)

No data is stored in this repository. See `data/README.md` for the licence.

## Layout

```
data/               download script; the data itself is not committed
notebooks/          the analysis, in order
src/                loading, sphere geometry, plotting, published reference values
tests/              checks on the helpers
reports/figures/    figures for the paper and the findings site
ANALYSIS_PLAN.md    choices fixed before the search is run on the real sky
```

## Acknowledgements

The code in this repository is written from scratch, with the team version as the baseline. The scaffold (loading, plotting helpers, tests) was written with AI assistance (Claude, Anthropic), which also guided the analysis and helped edit the written findings.

This project uses public data from the Pierre Auger Collaboration and is not affiliated with it.

## Licence

Code: MIT (`LICENSE`). The data keeps its own licence.