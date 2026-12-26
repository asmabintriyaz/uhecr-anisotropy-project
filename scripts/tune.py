"""How the settings of the exposure-corrected methods compare, on simulated skies only.

    python scripts/tune.py          # about 5 minutes; prints the tables and saves reports/tuning.csv

Event directions are never used here. Only the list of energies is read from the data.

Note: the settings were first chosen with an earlier script (48 DBSCAN and 18 HDBSCAN
combinations) that was not kept. This one was written afterwards, before the real-sky run,
to check that choice on new simulated skies.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np
import pandas as pd

from src import methods as m
from src.parallel import score_all
from src.simulate import fake_sky, plant

SEED = 1047                                     # not shared with any notebook
N_EMPTY, N_PLANTED = 400, 200
HOTSPOTS = [(90, 15), (60, 10)]                 # (events, spread in degrees)

QUANTILES = (0.95, 0.975, 0.99, 0.999)
HDBSCAN_SETTINGS = [(size, near) for size in (15, 25, 40) for near in (20, 40)]
KNN_SETS = {"team: 5, 10, 20": (5, 10, 20), "chosen: 25, 50, 100, 150": m.KS, "wide: 100, 200, 300": (100, 200, 300)}


def make_sky(job):
    kind, i = job
    rng = np.random.default_rng([SEED, kind, i])
    sky = fake_sky(len(m.ENERGY), rng)
    if kind:
        n_extra, spread = HOTSPOTS[kind - 1]
        sky = plant(sky, m.ENERGY, fake_sky(1, rng)[0], n_extra, spread, rng)
    return sky


def score(job):
    sky = make_sky(job)
    return np.concatenate([m.corrected_dbscan(sky, q) for q in QUANTILES]
                          + [m.corrected_hdbscan(sky, *s) for s in HDBSCAN_SETTINGS]
                          + [m.corrected_knn(sky, ks) for ks in KNN_SETS.values()])


def main():
    jobs = [(0, i) for i in range(N_EMPTY)] + [(k, i) for k in (1, 2) for i in range(N_PLANTED)]
    scores = score_all(score, jobs)
    null = scores[:N_EMPTY]
    planted = [scores[N_EMPTY + k * N_PLANTED:][:N_PLANTED] for k in range(len(HOTSPOTS))]

    rows, start = [], 0
    blocks = ([("DBSCAN", f"quantile {q}", 12) for q in QUANTILES]
              + [("HDBSCAN", f"min_cluster_size {a}, min_samples {b}", 3) for a, b in HDBSCAN_SETTINGS]
              + [("kNN", name, 3 * len(ks)) for name, ks in KNN_SETS.items()])
    for method, setting, width in blocks:
        part = slice(start, start + width)
        start += width
        power = [(m.corrected_p(p[:, part], null[:, part]) <= 0.05).mean() for p in planted]
        rows.append([method, setting, *power])
    table = pd.DataFrame(rows, columns=["method", "setting"] + [f"{n} events, {s} deg" for n, s in HOTSPOTS])
    table.to_csv(ROOT / "reports" / "tuning.csv", index=False)
    print("Share of planted skies detected, at a 5% false-alarm rate after correction")
    print(table.to_string(index=False))


if __name__ == "__main__":
    main()
