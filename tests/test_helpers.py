import numpy as np
import pytest

from src import data, published
from src.sphere import separation, sky_grid, to_radec, to_unit


def test_ra_wraps_around():
    assert separation(to_unit(359, 0), to_unit(1, 0))[0, 0] == pytest.approx(2)


def test_ra_shrinks_near_the_pole():
    assert separation(to_unit(0, -80), to_unit(20, -80))[0, 0] < 4


def test_round_trip():
    rng = np.random.default_rng(0)
    ra, dec = rng.uniform(0, 360, 500), rng.uniform(-89, 89, 500)
    ra2, dec2 = to_radec(to_unit(ra, dec))
    np.testing.assert_allclose(ra2, ra, atol=1e-9)
    np.testing.assert_allclose(dec2, dec, atol=1e-9)


def test_grid_is_even():
    """A 20 degree circle should hold about the same share of grid points anywhere."""
    grid = sky_grid(20_000)
    share = (separation(to_unit([0, 90, 200, 10], [0, 85, -45, -89]), grid) < 20).mean(axis=1)
    np.testing.assert_allclose(share, (1 - np.cos(np.radians(20))) / 2, rtol=0.02)


@pytest.mark.skipif(not data.EVENT_FILE.exists(), reason="run data/download.py first")
def test_event_counts_match_the_paper():
    events = data.load_events()
    assert len(events) == published.N_EVENTS
    assert (events.zenith_deg < 60).sum() == published.N_VERTICAL
    assert (events.zenith_deg >= 60).sum() == published.N_INCLINED
