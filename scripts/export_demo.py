"""Export what the website needs into docs/data.js and docs/real-sky.js. Run after run_simulations.py.

Holds the scores of the 1,000 empty skies, the detector's coverage and event counts.
No Auger event is included: the demo only uses simulated skies, and real-sky.js only holds
the circle scan's result at each of its stops.
"""
import base64
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np

from src import methods as m
from src.data import load_events
from src.simulate import RUNNING_TOTAL, SIN_GRID
from src.sphere import to_radec, to_unit

PROCESSED = ROOT / "data" / "processed"


def pack(array, kind):
    return base64.b64encode(np.ascontiguousarray(array, dtype=kind).tobytes()).decode()


_, share = m.scan_grid()
team, corrected, scan = (np.load(PROCESSED / f"{name}_null.npy") for name in ("team_dbscan", "corrected_dbscan", "scan"))
data = {
    "n": len(m.ENERGY),
    "counts": {str(t): int((m.ENERGY >= t).sum()) for t in sorted({*m.THRESHOLDS.tolist(), *m.ENERGY_CUTS})},
    "thresholds": m.THRESHOLDS.tolist(), "radii": m.RADII.tolist(),
    "teamSettings": [[eps, c] for eps, counts in m.TEAM_SETTINGS.items() for c in counts],
    "cuts": list(m.ENERGY_CUTS),
    "correctedSettings": [[cut, eps, m.crowded(int((m.ENERGY >= cut).sum()), eps)] for cut in m.ENERGY_CUTS for eps in m.EPS],
    "sinGrid": [SIN_GRID[0], SIN_GRID[-1], len(SIN_GRID)],
    "runningTotal": pack(RUNNING_TOTAL, "<f4"),
    "shareMax": float(share.max()), "share": pack(np.round(share / share.max() * 65535), "<u2"),
    "teamNull": pack(team, "<u2"), "correctedNull": pack(corrected, "<u2"), "scanNull": pack(scan, "<f4"),
}
(ROOT / "docs").mkdir(exist_ok=True)
(ROOT / "docs" / "data.js").write_text("// Written by scripts/export_demo.py\nvar DEMO_DATA = " + json.dumps(data) + ";\n", encoding="utf-8")

# The real sky's scan: how unusual each stop is (best of all sizes and thresholds), as in notebook 03
events = load_events()
real_map = m.scan_all(to_unit(events["ra_deg"].to_numpy(), events["dec_deg"].to_numpy()))
positions, _ = m.scan_grid()
radius, position, _ = np.unravel_index(real_map.argmax(), real_map.shape)
ra, dec = (float(v[0]) for v in to_radec(positions[position]))
best = real_map.max(axis=(0, 2))
real = {"values": pack(np.round(best / best.max() * 255), "u1"), "best": round(float(best.max()), 2),
        "centre": [round(ra, 2), round(dec, 2)], "radius": int(m.RADII[radius]), "centaurusA": [201.4, -43.0]}
(ROOT / "docs" / "real-sky.js").write_text("// Written by scripts/export_demo.py\nvar REAL_SKY = " + json.dumps(real) + ";\n", encoding="utf-8")
print("docs/data.js and docs/real-sky.js written")
