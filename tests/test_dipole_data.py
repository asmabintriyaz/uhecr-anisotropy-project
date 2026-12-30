"""Checks on the Layer 2 download and loader, using a small made-up file."""
import numpy as np
import pytest

from data import download
from src import data

HEADER = "##  Cosmic Rays above 8\u00d710^18 eV\n# year day  dec RA azimuth weight  UTC\n"
ROWS = "2004 1 -30.5 100.25 45.0 1.002 1072915200\n2016 244 10.0 359.9 -120.0 0.998 1472601600\n"


def test_columns_land_in_the_right_place(tmp_path):
    file = tmp_path / "events.dat"
    file.write_text(HEADER + ROWS, encoding="utf-8")
    events = data.load_dipole_events(file)
    assert len(events) == 2
    np.testing.assert_allclose(events["dec_deg"], [-30.5, 10.0])
    np.testing.assert_allclose(events["ra_deg"], [100.25, 359.9])
    np.testing.assert_allclose(events["weight"], [1.002, 0.998])
    assert events["time"].dt.year.tolist() == [2004, 2016]


def test_missing_file_says_what_to_run(tmp_path):
    with pytest.raises(FileNotFoundError, match="--dipole"):
        data.load_dipole_events(tmp_path / "nothing.dat")


def test_incomplete_download_is_refused(tmp_path, monkeypatch):
    monkeypatch.setattr(download, "RAW_DIR", tmp_path)
    with pytest.raises(SystemExit, match="found 2"):
        download.save_dipole((HEADER + ROWS).encode())
    assert not list(tmp_path.iterdir())


def test_complete_download_is_saved_unchanged(tmp_path, monkeypatch):
    monkeypatch.setattr(download, "RAW_DIR", tmp_path)
    monkeypatch.setattr(download, "DIPOLE_ROWS", 2)
    blob = (HEADER + ROWS).encode()
    download.save_dipole(blob)
    assert (tmp_path / download.DIPOLE_FILE).read_bytes() == blob
