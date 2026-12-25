"""Geometry on the celestial sphere. Angles go in and come out in degrees."""
import numpy as np


def to_unit(ra_deg, dec_deg):
    """(RA, Dec) to 3D unit vectors, shape (n, 3).

    Raw RA/Dec breaks in two places: RA jumps from 360 to 0, and one degree of RA
    shrinks towards the poles. Unit vectors have neither problem.
    """
    ra, dec = np.radians(np.atleast_1d(ra_deg)), np.radians(np.atleast_1d(dec_deg))
    return np.column_stack([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)])


def to_radec(vectors):
    """3D vectors to (RA, Dec), with RA in [0, 360). Vectors need not have length 1."""
    v = np.atleast_2d(vectors)
    v = v / np.linalg.norm(v, axis=1, keepdims=True)
    ra = np.degrees(np.arctan2(v[:, 1], v[:, 0])) % 360
    dec = np.degrees(np.arcsin(np.clip(v[:, 2], -1, 1)))
    return ra, dec


def separation(a, b):
    """Angle between every vector in a and every vector in b, shape (len(a), len(b))."""
    a, b = np.atleast_2d(a), np.atleast_2d(b)
    return np.degrees(np.arccos(np.clip(a @ b.T, -1, 1)))


def sky_grid(n):
    """n nearly evenly spaced unit vectors (Fibonacci lattice): test positions for a scan.

    Auger uses HEALPix. This needs no extra package, and healpy is awkward on Windows.
    """
    i = np.arange(n)
    z = 1 - (2 * i + 1) / n
    lon = np.pi * (1 + np.sqrt(5)) * i
    r = np.sqrt(1 - z**2)
    return np.column_stack([r * np.cos(lon), r * np.sin(lon), z])
