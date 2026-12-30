"""Download the Auger event files: Layer 1 from Zenodo, Layer 2 from Auger's public data page.

    python data/download.py                 download, verify, extract
    python data/download.py --zip FILE      extract from a zip you downloaded yourself
    python data/download.py --dipole        download the Layer 2 events (8 EeV and above)
"""
import argparse
import hashlib
import io
import json
import urllib.request
import zipfile
from pathlib import Path

RECORD = "https://zenodo.org/api/records/6759610"
MD5 = "458fa456df118a516716ab0d1b5dca04"   # listed on the Zenodo record page
EVENT_FILE = "AugerApJS2022_Yr_JD_UTC_Th_Ph_RA_Dec_E_Expo.dat"
DIPOLE_URL = "https://www.auger.org/document-centre-public?task=download.send&id=4642&catid=78&m=0"
DIPOLE_FILE = "Arrival_directions_8EeV_Science_2017.dat"
DIPOLE_ROWS = 32187                         # the number of events in Science 357, 1266 (2017)
RAW_DIR = Path(__file__).resolve().parent / "raw"


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "uhecr-anisotropy-project"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def download_zip():
    files = json.loads(fetch(RECORD))["files"]
    url = next(f["links"]["self"] for f in files if f["key"].endswith(".zip"))
    print("Downloading", url)
    return fetch(url)


def extract(blob):
    """Copy only the event file out of the archive."""
    with zipfile.ZipFile(io.BytesIO(blob)) as archive:
        # macOS zips can hold a "._name" twin of each file, so match the exact name
        member = next((n for n in archive.namelist() if n.split("/")[-1] == EVENT_FILE), None)
        if member is None:
            raise SystemExit(f"{EVENT_FILE} is not in this zip")
        RAW_DIR.mkdir(parents=True, exist_ok=True)
        target = RAW_DIR / EVENT_FILE
        target.write_bytes(archive.read(member))
    print("Saved", target)


def save_dipole(blob):
    """Save the Layer 2 file as it is. Auger lists no checksum, so the number of events is checked."""
    rows = sum(1 for line in blob.splitlines() if line.strip() and not line.startswith(b"#"))
    if rows != DIPOLE_ROWS:
        raise SystemExit(f"Expected {DIPOLE_ROWS} events, found {rows}: incomplete, or Auger has changed the file.")
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    (RAW_DIR / DIPOLE_FILE).write_bytes(blob)
    print("Saved", RAW_DIR / DIPOLE_FILE)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--zip", type=Path, help="use a zip you already downloaded")
    parser.add_argument("--dipole", action="store_true", help="download the Layer 2 events instead")
    args = parser.parse_args()

    if args.dipole:
        print("Downloading", DIPOLE_URL)
        save_dipole(fetch(DIPOLE_URL))
        raise SystemExit

    blob = args.zip.read_bytes() if args.zip else download_zip()
    if hashlib.md5(blob).hexdigest() != MD5:
        raise SystemExit("Checksum mismatch: the file is incomplete or Zenodo has a new version.")
    extract(blob)
