**Headline result: not available yet. The analysis is in progress.**

# Ultra High Energy: is the cosmic-ray sky anisotropic?

Which unsupervised methods can recover the known Centaurus excess in the Pierre Auger data, and how strong must an excess be before each one sees it?

## How to run

```bash
git clone https://github.com/asmabintriyaz/uhecr-anisotropy-project.git
cd uhecr-anisotropy-project
python -m venv .venv
# Windows: .venv\Scripts\activate      macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python data/download.py      # fetches the event file from Zenodo
python -m pytest             # checks the helpers
```

Then run the notebooks in order: `01_eda`, `02_preprocessing`, `03_modelling`, `04_evaluation`.

## Layout

```
data/               download script; the data itself is not committed
notebooks/          the analysis, in order
src/                loading, sphere geometry, plotting, published reference values
tests/              checks on the helpers
reports/figures/    figures used in the paper and the findings site
ANALYSIS_PLAN.md    choices fixed before the search is run on the real sky
```

## Data

2,635 cosmic rays with energy of 32 EeV or more, recorded by the Pierre Auger Observatory from 2004 to 2020.

- Paper: The Pierre Auger Collaboration, *Astrophys. J.* 935, 170 (2022), [doi:10.3847/1538-4357/ac7d4e](https://doi.org/10.3847/1538-4357/ac7d4e)
- Data: [doi:10.5281/zenodo.6759610](https://doi.org/10.5281/zenodo.6759610)

See `data/README.md` for the licence.

## Background

This is a solo rebuild of a DSAI 4102 group project at the University of Doha for Science and Technology (Fall 2026) by Arlene Riona Devasahayarajan, Syeda Maymona Mustafa, Asma Riyaz and Rizan Mohammed. The [team version](https://github.com/Maymona-M/dsai4102-uhecr-anisotropy) found no significant clustering and is the baseline here. The code in this repository is written from scratch.

The repository scaffold (loading, plotting helpers, tests) was written with AI assistance (Claude, Anthropic).

## Licence

Code: MIT (`LICENSE`). The data keeps its own licence.
