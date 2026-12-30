"""Score the simulated skies that notebook 08 needs. Run once, before notebook 08.

    python scripts/run_dipole_simulations.py        # about 3 hours with 4 workers

Progress is saved in data/processed/ after every 100 skies, so the script can be stopped with Ctrl+C
and started again. Delete a file to redo it. No part uses the real sky.
"""
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np

from src.dipole import N_EVENTS, all_scores
from src.parallel import score_all

OUT = ROOT / "data" / "processed"
PIECE = 100                                     # skies between two saves


def batch(kind, count, strength=0, n=N_EVENTS):
    return [(kind, i, strength, n) for i in range(count)]


# The numbers of skies are fixed in ANALYSIS_PLAN.md
PARTS = {
    "dipole_false_alarm": batch("false alarm", 1000),
    "dipole_found_6.5": batch("dipole", 1000, 0.065),
    "dipole_found_2": batch("dipole", 200, 0.02),
    "dipole_found_4": batch("dipole", 200, 0.04),
    "dipole_found_10": batch("dipole", 200, 0.10),
    "dipole_found_15": batch("dipole", 200, 0.15),
}
for n in (2635, 8000, 16000):                   # fewer events need their own empty skies to compare with
    PARTS[f"dipole_empty_{n}_events"] = batch("empty", 1000, n=n)
    PARTS[f"dipole_found_{n}_events"] = batch("dipole", 200, 0.065, n)


def run(name, jobs):
    path = OUT / f"{name}.npy"
    rows = np.load(path) if path.exists() else None
    done = 0 if rows is None else len(rows)
    if done == len(jobs):
        print(f"{name}: already saved", flush=True)
        return
    start, already = time.time(), done
    while done < len(jobs):
        new = score_all(all_scores, jobs[done:done + PIECE])
        rows = new if rows is None else np.vstack([rows, new])
        done = len(rows)
        unfinished = OUT / f"{name}.part.npy"   # written first, so stopping halfway can't spoil a file
        np.save(unfinished, rows)
        os.replace(unfinished, path)
        minutes = (time.time() - start) / 60
        left = minutes / (done - already) * (len(jobs) - done)
        print(f"{name}: {done} of {len(jobs)} skies, about {left:.0f} min left for this part", flush=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, jobs in PARTS.items():
        run(name, jobs)


if __name__ == "__main__":
    main()
