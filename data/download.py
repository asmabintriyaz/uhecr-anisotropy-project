"""Download the Auger ApJS 2022 event file from Zenodo.

    python data/download.py                 download, verify, extract
    python data/download.py --zip FILE      extract from a zip you downloaded yourself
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


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--zip", type=Path, help="use a zip you already downloaded")
    args = parser.parse_args()

    blob = args.zip.read_bytes() if args.zip else download_zip()
    if hashlib.md5(blob).hexdigest() != MD5:
        raise SystemExit("Checksum mismatch: the file is incomplete or Zenodo has a new version.")
    extract(blob)
