"""Load the event file."""
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
EVENT_FILE = ROOT / "data" / "raw" / "AugerApJS2022_Yr_JD_UTC_Th_Ph_RA_Dec_E_Expo.dat"

NAMES = {
    "UTC": "utc", "Th": "zenith_deg", "Ph": "azimuth_deg",
    "RA": "ra_deg", "Dec": "dec_deg", "E": "energy_eev", "Expo": "cum_exposure",
}


def load_events(path=EVENT_FILE):
    """One row per cosmic ray. No rows are dropped and no values are changed."""
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(f"{path} not found. Run: python data/download.py")
    with open(path) as f:
        header = f.readline().lstrip("#").split()      # names come from the file itself
    raw = pd.read_csv(path, sep=r"\s+", comment="#", header=None, names=header)
    events = raw[list(NAMES)].rename(columns=NAMES)
    events.insert(1, "time", pd.to_datetime(events["utc"], unit="s", utc=True))
    return events
