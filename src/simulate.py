"""Simulated skies as Auger would see them. Built and checked in notebook 02."""
import numpy as np

from src import published
from src.sphere import to_unit

LATITUDE = -35.2                                # Auger's latitude, degrees
NORTH_LIMIT = np.sin(np.radians(44.8))          # sin(dec) of the northern edge


def exposure(dec_deg, max_zenith, latitude=LATITUDE):
    """Relative time each declination is in view, up to a maximum zenith angle (Sommers 2001)."""
    lat, dec, zen = np.radians(latitude), np.radians(dec_deg), np.radians(max_zenith)
    x = (np.cos(zen) - np.sin(lat) * np.sin(dec)) / (np.cos(lat) * np.cos(dec))
    h = np.arccos(np.clip(x, -1, 1))
    return np.cos(lat) * np.cos(dec) * np.sin(h) + h * np.sin(lat) * np.sin(dec)


SIN_GRID = np.linspace(-0.9999, 0.9999, 2000)
_dec = np.degrees(np.arcsin(SIN_GRID))
_vertical = exposure(_dec, 60)
_inclined = exposure(_dec, 80) - _vertical
TOTAL = (published.EXPOSURE_VERTICAL * _vertical / _vertical.sum()
         + published.EXPOSURE_INCLINED * _inclined / _inclined.sum())
TOTAL = TOTAL / TOTAL.sum()
RUNNING_TOTAL = np.cumsum(TOTAL)


def fake_sky(n, rng):
    """n isotropic events seen through Auger's exposure, as unit vectors."""
    dec = np.degrees(np.arcsin(np.interp(rng.random(n), RUNNING_TOTAL, SIN_GRID)))
    return to_unit(rng.uniform(0, 360, n), dec)


def plant(sky, energy, centre, n_extra, spread_deg, rng, min_energy=38):
    """Swap n_extra events above min_energy for a hotspot. The total stays fixed."""
    cloud = centre + np.radians(spread_deg) * rng.normal(size=(5 * n_extra, 3))
    cloud /= np.linalg.norm(cloud, axis=1, keepdims=True)
    cloud = cloud[cloud[:, 2] < NORTH_LIMIT][:n_extra]
    swap = rng.choice(np.flatnonzero(energy >= min_energy), n_extra, replace=False)
    planted = sky.copy()
    planted[swap] = cloud
    return planted