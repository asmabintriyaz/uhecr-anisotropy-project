import numpy as np
import pytest

from src import data
from src.simulate import fake_sky

if not data.EVENT_FILE.exists():
    pytest.skip("run data/download.py first", allow_module_level=True)

from src import methods as m


def test_flatten_makes_an_isotropic_sky_even():
    z = m.flatten(fake_sky(50_000, np.random.default_rng(0)))[:, 2]
    counts = np.histogram(z, bins=10, range=(-1, 1))[0]
    np.testing.assert_allclose(counts, 5000, rtol=0.06)


def test_corrected_p_is_fair():
    """On pure noise, p <= 0.05 should happen about 5% of the time, even with 10 settings."""
    rng = np.random.default_rng(0)
    p = m.corrected_p(rng.normal(size=(4000, 10)), rng.normal(size=(1000, 10)))
    assert 0.03 < (p <= 0.05).mean() < 0.07


def test_corrected_p_is_small_for_an_extreme_score():
    rng = np.random.default_rng(0)
    null = rng.normal(size=(1000, 1))
    assert m.corrected_p([[99.0]], null)[0] == pytest.approx(1 / 1001)


def test_scan_finds_a_planted_hotspot():
    from src.simulate import plant
    rng = np.random.default_rng(1)
    sky = fake_sky(len(m.ENERGY), rng)
    centre = fake_sky(1, rng)[0]
    assert m.circle_scan(plant(sky, m.ENERGY, centre, 180, 5, rng))[0] > m.circle_scan(sky)[0] + 3


def test_flatten_handles_the_northern_edge():
    """Rounding must not push an event at the edge of the visible sky off the sphere."""
    from src.sphere import to_unit
    assert np.isfinite(m.flatten(to_unit([10, 10, 10], [44.79, -89.99, 0]))).all()
