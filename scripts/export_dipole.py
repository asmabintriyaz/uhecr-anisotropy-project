"""Export the dipole section of the website into docs/dipole.js. Run after run_dipole_simulations.py.

Holds one simulated sky for each dipole strength, and how often each search found something in the
skies of notebook 08. Nothing from the real sky is included.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np

from src.dipole import COLUMNS, N_EVENTS, POSITIONS, RADII, RAYLEIGH, dipole_sky, expected_share
from src.methods import corrected_p

RADIUS, RANGE = 45, 0.06                        # degrees; the map's colours stop at 6% either side of even
FILES = {0: "false_alarm", 2: "found_2", 4: "found_4", 6.5: "found_6.5", 10: "found_10", 15: "found_15"}


def load(name):
    return np.load(ROOT / "data" / "processed" / f"dipole_{name}.npy")


# How often each search finds something, worked out as in notebook 08
null = np.hstack([load("scan_null"), load("dbscan_null"), load("knn_null")])
found, skies = {}, {}
for strength, name in FILES.items():
    scores = load(name)
    skies[strength] = len(scores)
    for search, columns in COLUMNS.items():
        hits = corrected_p(scores[:, columns], null[:, columns]) <= 0.05
        found.setdefault(search, []).append(round(100 * float(hits.mean()), 1))
    hits = np.exp(-N_EVENTS * scores[:, RAYLEIGH] ** 2 / 4) <= 0.05
    found.setdefault("Rayleigh test", []).append(round(100 * float(hits.mean()), 1))

# The maps: events within 45 degrees of each stop, compared with an even sky. Every strength starts
# from the same random numbers, so that moving the slider changes the dipole and as little else as possible.
expected = N_EVENTS * expected_share()[:, list(RADII).index(RADIUS)]
maps = []
for strength in FILES:
    sky = dipole_sky(N_EVENTS, strength / 100, np.random.default_rng(47))
    seen = np.array([np.count_nonzero(sky @ stop >= np.cos(np.radians(RADIUS))) for stop in POSITIONS])
    ratio = seen / expected - 1
    print(f"{strength}%: from {100 * ratio.min():.1f}% to {100 * ratio.max():.1f}%, {len(sky)} events")
    maps.append(base64.b64encode(np.round(255 * np.clip(0.5 + ratio / (2 * RANGE), 0, 1)).astype("u1").tobytes()).decode())

data = {"strengths": list(FILES), "skies": list(skies.values()), "found": found, "direction": [100, -24], "maps": maps}
(ROOT / "docs" / "dipole.js").write_text("// Written by scripts/export_dipole.py\nvar DIPOLE = " + json.dumps(data) + ";\n", encoding="utf-8")
for search, shares in found.items():
    print(f"{search:28}", shares)
print("docs/dipole.js written")
