"""The five methods from notebook 03, in one place so notebook 04 scores every sky the same way.

Each method takes one sky (unit vectors, same order as the event file) and returns one score per
setting. Larger always means more clustered. Settings are fixed in ANALYSIS_PLAN.md.
"""
import numpy as np
from scipy.special import xlogy
from scipy.stats import binom
from sklearn.cluster import DBSCAN, HDBSCAN
from sklearn.neighbors import NearestNeighbors

from src.data import load_events
from src.simulate import NORTH_LIMIT, RUNNING_TOTAL, SIN_GRID, TOTAL
from src.sphere import sky_grid, to_radec, to_unit

ENERGY = load_events()["energy_eev"].to_numpy()

# --- 1. Team DBSCAN: {radius in degrees: the three minPts values} -------------------------------
TEAM_SETTINGS = {10: (48, 54, 60), 15: (103, 112, 118), 20: (179, 189, 195),
                 25: (271, 283, 292), 30: (384, 398, 406)}


def chord(angle_deg):
    """Straight-line distance between two unit vectors separated by this angle."""
    return 2 * np.sin(np.radians(angle_deg) / 2)


def largest_cluster(points, eps, min_samples):
    labels = DBSCAN(eps=chord(eps), min_samples=min_samples).fit_predict(points)
    return np.bincount(labels + 1, minlength=2)[1:].max()


def team_dbscan(sky):
    return np.array([largest_cluster(sky, eps, m) for eps, ms in TEAM_SETTINGS.items() for m in ms])


# --- 2. Circle scan -----------------------------------------------------------------------------
THRESHOLDS = np.arange(32, 81, 3)
RADII = np.arange(3, 31, 3)
_EDGES = np.cos(np.radians(RADII))
_ABOVE = np.array([ENERGY >= t for t in THRESHOLDS]).T.astype("float32")
_grid = {}


def scan_grid():
    """Test positions, and the share of isotropic events expected in each circle. Built once."""
    if not _grid:
        positions = sky_grid(4000)
        positions = positions[positions[:, 2] < NORTH_LIMIT]
        fine = sky_grid(100_000)
        weight = np.interp(fine[:, 2], SIN_GRID, TOTAL)
        weight /= weight.sum()
        _grid["positions"] = positions
        _grid["share"] = np.array([[weight[fine @ p >= e].sum() for e in _EDGES] for p in positions])
    return _grid["positions"], _grid["share"]


def scan_all(sky):
    """Li-Ma significance for every radius, position and energy threshold."""
    positions, share = scan_grid()
    total = _ABOVE.sum(axis=0)
    closeness = positions @ sky.T
    result = []
    for j, edge in enumerate(_EDGES):
        seen = (closeness >= edge).astype("float32") @ _ABOVE
        expected = total * share[:, [j]]
        rest, rest_expected = total - seen, total - expected
        li_ma = np.sqrt(np.maximum(0, 2 * (xlogy(seen, seen / expected) + xlogy(rest, rest / rest_expected))))
        result.append(np.where(seen > expected, li_ma, 0))
    return np.array(result)


def circle_scan(sky):
    return np.array([scan_all(sky).max()])


# --- 3 to 5. Exposure-corrected methods ---------------------------------------------------------
ENERGY_CUTS = (32, 40, 50)
EPS = (10, 15, 20, 25)
CROWDED = 0.99                                  # a spot this busy happens by luck 1% of the time
MIN_CLUSTER_SIZE, MIN_SAMPLES = 25, 40
KS = (25, 50, 100, 150)


def flatten(sky):
    """Stretch declination so that an isotropic sky, seen by Auger, becomes uniform."""
    ra, dec = to_radec(sky)
    z = 2 * np.interp(np.sin(np.radians(dec)), SIN_GRID, RUNNING_TOTAL) - 1
    return to_unit(ra, np.degrees(np.arcsin(np.clip(z, -1, 1))))     # clip: rounding can push z just past 1


def crowded(n, eps, quantile=CROWDED):
    """minPts: the neighbour count that luck exceeds (1 - quantile) of the time."""
    return int(binom.ppf(quantile, n - 1, (1 - np.cos(np.radians(eps))) / 2)) + 1


def corrected_dbscan(sky, quantile=CROWDED):
    sizes = []
    for cut in ENERGY_CUTS:
        flat = flatten(sky[ENERGY >= cut])
        sizes += [largest_cluster(flat, eps, crowded(len(flat), eps, quantile)) for eps in EPS]
    return np.array(sizes)


def contrast(flat, members):
    """How overfull a cluster's own circle is, in standard deviations."""
    centre = members.mean(axis=0)
    centre /= np.linalg.norm(centre)
    edge = np.quantile(members @ centre, 0.2)
    seen, chance = (flat @ centre >= edge).sum(), (1 - edge) / 2
    expected = len(flat) * chance
    return (seen - expected) / np.sqrt(expected * (1 - chance))


def corrected_hdbscan(sky, min_cluster_size=MIN_CLUSTER_SIZE, min_samples=MIN_SAMPLES):
    scores = []
    for cut in ENERGY_CUTS:
        flat = flatten(sky[ENERGY >= cut])
        labels = HDBSCAN(min_cluster_size=min_cluster_size, min_samples=min_samples, copy=True).fit_predict(flat)
        scores.append(max([contrast(flat, flat[labels == k]) for k in range(labels.max() + 1)], default=0))
    return np.array(scores)


def corrected_knn(sky, ks=KS):
    """Highest density around any event, for each neighbour count k. 1 = as expected."""
    scores = []
    for cut in ENERGY_CUTS:
        flat = flatten(sky[ENERGY >= cut])
        distance = NearestNeighbors(n_neighbors=max(ks) + 1).fit(flat).kneighbors(flat)[0]
        scores += [(k / (len(flat) * distance[:, k] ** 2 / 4)).max() for k in ks]
    return np.array(scores)


METHODS = {
    "Team DBSCAN": team_dbscan,
    "Circle scan": circle_scan,
    "Corrected DBSCAN": corrected_dbscan,
    "Corrected HDBSCAN": corrected_hdbscan,
    "Corrected kNN": corrected_knn,
}


# --- Turning many scores into one p-value -------------------------------------------------------
def corrected_p(scores, null):
    """p-value after paying for every setting tried (min-p method, Westfall and Young 1993).

    The sky being tested joins the null skies, and every sky in that group gets its smallest
    p-value over the settings, worked out the same way. The answer is the share of the group whose
    smallest p-value is at least as small as the tested sky's. The lowest possible value is 1 / (n + 1).
    """
    scores, n = np.atleast_2d(scores), len(null)
    ordered = np.sort(null, axis=0)
    # how many null skies reach each null sky's score (itself included), for every setting
    own = np.column_stack([n - np.searchsorted(ordered[:, j], null[:, j], side="left") for j in range(null.shape[1])])
    result = []
    for score in scores:
        smallest = 1 + (null >= score).sum(axis=0).min()
        null_smallest = (own + (score >= null)).min(axis=1)
        result.append((1 + (null_smallest <= smallest).sum()) / (n + 1))
    return np.array(result)
