"""Score the simulated skies for notebook 05. Run once: python scripts/run_ablation.py"""
import sys
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np

from src import methods as m
from src.parallel import score_all
from src.simulate import fake_sky, plant

OUT = ROOT / "data" / "processed"
SEED = 47                                                # same seeds as notebook 04, so the same skies
N = len(m.ENERGY)
VERSIONS = list(product([False, True], repeat=3))        # (even, cuts, new_settings)


def dbscan_scores(sky, even, cuts, new_settings):
    sizes = []
    for cut in (m.ENERGY_CUTS if cuts else (32,)):
        points = sky[m.ENERGY >= cut]
        if even:
            points = m.flatten(points)
        if new_settings:
            settings = [(eps, m.crowded(len(points), eps)) for eps in m.EPS]
        else:
            left = len(points) / len(sky)
            settings = [(eps, round(c * left)) for eps, counts in m.TEAM_SETTINGS.items() for c in counts]
        sizes += [m.largest_cluster(points, eps, min_points) for eps, min_points in settings]
    return np.array(sizes)


def every_version(sky):
    return np.concatenate([dbscan_scores(sky, *version) for version in VERSIONS])


def null_skies():
    rng = np.random.default_rng(SEED)
    return [fake_sky(N, rng) for _ in range(1000)]


def check_sky(i):
    return every_version(fake_sky(N, np.random.default_rng([SEED, 1, i])))


def hotspot_sky(i):
    rng = np.random.default_rng([SEED, 4, i])
    centre = fake_sky(1, rng)[0]
    return every_version(plant(fake_sky(N, rng), m.ENERGY, centre, 90, 15, rng))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    parts = {
        "ablation_null": (every_version, null_skies),
        "ablation_false_alarm": (check_sky, lambda: range(1000)),
        "ablation_hotspot": (hotspot_sky, lambda: range(1000)),
    }
    for name, (function, jobs) in parts.items():
        path = OUT / f"{name}.npy"
        if path.exists():
            print(name, "already saved", flush=True)
            continue
        np.save(path, score_all(function, jobs()))
        print(name, "done", flush=True)