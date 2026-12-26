"""Score the simulated skies that notebook 04 needs. Run once, before notebook 04.

    python scripts/run_simulations.py       # about 30 minutes with 4 workers

Each part is saved in data/processed/ and skipped if it is already there. Delete a file to redo it.
Only the "shuffled" and "smoothed" null skies use the real declinations. No part scores the real sky.
"""
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np
from scipy.stats import gaussian_kde

from src import methods as m
from src.data import load_events
from src.parallel import score_all
from src.simulate import NORTH_LIMIT, fake_sky, plant
from src.sphere import to_unit

OUT = ROOT / "data" / "processed"
SEED = 47
N = len(m.ENERGY)
COUNTS = (30, 60, 90, 120, 180)
SPREADS = (5, 10, 15, 20)
SKIES = 100                                     # per combination of count and spread
N_RETEST = 1000                                 # new skies for the Centaurus-like case (see ANALYSIS_PLAN.md)
N_CHECK = 1000                                  # isotropic skies for the false-alarm check


def every_method(sky):
    """All five methods' scores in one row, in the order of m.METHODS."""
    return np.concatenate([method(sky) for method in m.METHODS.values()])


def check_sky(i):
    """A new isotropic sky, not one of the 1,000 null skies."""
    return every_method(fake_sky(N, np.random.default_rng([SEED, 1, i])))


def planted_sky(job):
    count, spread, i = job
    rng = np.random.default_rng([SEED, 2, count, spread, i])
    centre = fake_sky(1, rng)[0]                # random position, following the exposure
    return every_method(plant(fake_sky(N, rng), m.ENERGY, centre, count, spread, rng))


def retest_sky(i):
    """The Centaurus-like case again (90 events, 15 degrees), on skies not used before."""
    rng = np.random.default_rng([SEED, 4, i])
    centre = fake_sky(1, rng)[0]
    return every_method(plant(fake_sky(N, rng), m.ENERGY, centre, 90, 15, rng))


def alternative_nulls(kind):
    """The two other ways to simulate a sky with no sources. Both reuse the observed declinations."""
    dec = load_events()["dec_deg"].to_numpy()
    rng = np.random.default_rng([SEED, 3, int(kind == "smoothed")])
    smooth = gaussian_kde(np.sin(np.radians(dec)))
    skies = []
    for _ in range(1000):
        if kind == "smoothed":                  # the team's method: a smoothed curve, folded at the edges
            z = smooth.resample(N, seed=rng).ravel()
            z = np.where(z < -1, -2 - z, z)
            z = np.where(z > NORTH_LIMIT, 2 * NORTH_LIMIT - z, z)
            dec = np.degrees(np.arcsin(np.clip(z, -1, NORTH_LIMIT)))
        skies.append(to_unit(rng.uniform(0, 360, N), dec))
    return skies


def null_skies():
    """The same 1,000 isotropic skies as notebook 03."""
    rng = np.random.default_rng(SEED)
    return [fake_sky(N, rng) for _ in range(1000)]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    grid = [(c, s, i) for c in COUNTS for s in SPREADS for i in range(SKIES)]
    parts = {
        "team_dbscan_null": (m.team_dbscan, null_skies),
        "scan_null": (m.circle_scan, null_skies),
        "corrected_dbscan_null": (m.corrected_dbscan, null_skies),
        "corrected_hdbscan_null": (m.corrected_hdbscan, null_skies),
        "corrected_knn_null": (m.corrected_knn, null_skies),
        "false_alarm_scores": (check_sky, lambda: range(N_CHECK)),
        "planted_scores": (planted_sky, lambda: grid),
        "retest_scores": (retest_sky, lambda: range(N_RETEST)),
        "team_null_shuffled": (m.team_dbscan, lambda: alternative_nulls("shuffled")),
        "team_null_smoothed": (m.team_dbscan, lambda: alternative_nulls("smoothed")),
    }
    for name, (function, jobs) in parts.items():
        path = OUT / f"{name}.npy"
        if path.exists():
            print(f"{name}: already saved", flush=True)
            continue
        start = time.time()
        np.save(path, score_all(function, jobs()))
        print(f"{name}: done in {(time.time() - start) / 60:.1f} min", flush=True)


if __name__ == "__main__":
    main()
