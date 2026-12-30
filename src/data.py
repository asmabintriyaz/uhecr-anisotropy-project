"""Load the event files."""
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
EVENT_FILE = ROOT / "data" / "raw" / "AugerApJS2022_Yr_JD_UTC_Th_Ph_RA_Dec_E_Expo.dat"

NAMES = {
    "UTC": "utc", "Th": "zenith_deg", "Ph": "azimuth_deg",
    "RA": "ra_deg", "Dec": "dec_deg", "E": "energy_eev", "Expo": "cum_exposure",
}

DIPOLE_FILE = ROOT / "data" / "raw" / "Arrival_directions_8EeV_Science_2017.dat"
DIPOLE_NAMES = ["year", "day", "dec_deg", "ra_deg", "azimuth_deg", "weight", "utc"]    # order given in the file's header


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


def load_dipole_events(path=DIPOLE_FILE):
    """Layer 2: one row per cosmic ray of 8 EeV or more. The file has no energies."""
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(f"{path} not found. Run: python data/download.py --dipole")
    events = pd.read_csv(path, sep=r"\s+", comment="#", header=None, names=DIPOLE_NAMES, encoding_errors="replace")
    events.insert(0, "time", pd.to_datetime(events["utc"], unit="s", utc=True))
    return events
