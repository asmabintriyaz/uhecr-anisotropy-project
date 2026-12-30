"""Layer 2: the coverage and Rayleigh test from notebook 06, the skies and searches from notebook 07.

Notebook 07 builds each piece step by step. This copy lets many skies be scored in parallel.
"""
from functools import lru_cache

import numpy as np
from scipy.special import xlogy
from scipy.stats import binom

from src.simulate import NORTH_LIMIT, SIN_GRID, exposure
from src.sphere import sky_grid, to_radec, to_unit

COVERAGE = exposure(np.degrees(np.arcsin(SIN_GRID)), 80)
COVERAGE = COVERAGE / COVERAGE.sum()        # each value is a share of the expected events


def rayleigh(ra_deg, weight=None):
    """Strength of the dipole in right ascension, and the direction it points."""
    weight = np.ones(len(ra_deg)) if weight is None else np.asarray(weight)
    ra = np.radians(np.asarray(ra_deg))
    a = 2 / weight.sum() * (weight * np.cos(ra)).sum()
    b = 2 / weight.sum() * (weight * np.sin(ra)).sum()
    return np.hypot(a, b), np.degrees(np.arctan2(b, a)) % 360


# --- Simulated skies ----------------------------------------------------------------------------
N_EVENTS = 32187
DIPOLE = to_unit(100, -24)[0]                   # the published direction
MIDDLE = np.cumsum(COVERAGE) - COVERAGE / 2     # the middle of each strip, on a ruler from 0 to 1


def even_sky(n, rng):
    """n events from an even sky, seen through Auger's coverage, as unit vectors."""
    dec = np.degrees(np.arcsin(np.interp(rng.random(n), MIDDLE, SIN_GRID)))
    return to_unit(rng.uniform(0, 360, n), dec)


def dipole_sky(n, strength, rng):
    """The same with a dipole: events are turned away more often on its quiet side."""
    candidates = even_sky(2 * n, rng)
    chance = (1 + strength * (candidates @ DIPOLE)) / (1 + strength)
    return candidates[rng.random(len(candidates)) < chance][:n]


BATCHES = {"empty": 0, "false alarm": 1, "dipole": 2}      # each batch has its own random numbers


def make_sky(job):
    """job = (batch, number, strength, n). The same job always gives the same sky."""
    batch, number, strength, n = job
    rng = np.random.default_rng([47, BATCHES[batch], number, round(1000 * strength), n])
    return dipole_sky(n, strength, rng) if strength else even_sky(n, rng)


# --- Event weights ------------------------------------------------------------------------------
# Only the real sky has weights. With them, each search adds up weights instead of counting events.
def even_out(weight):
    """Scale the weights to average 1, so that they add up to the number of events."""
    weight = np.asarray(weight, float)
    return weight / weight.mean()


def weight_inside(closeness, edges, weight):
    """Total weight within every radius of one point. The edges are cosines, from large to small."""
    ring = np.searchsorted(edges[::-1], closeness, side="right")    # 0 is outside the widest circle
    return np.cumsum(np.bincount(ring, weight, len(edges) + 1)[::-1])[:-1]


# --- Circle scan --------------------------------------------------------------------------------
RADII = np.array([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 45, 60, 75, 90])
AS_BUILT = RADII <= 30                          # the Layer 1 sizes; the others are the widened scan
POSITIONS = sky_grid(4000)
POSITIONS = POSITIONS[POSITIONS[:, 2] < NORTH_LIMIT]


def count_inside(sky, weight=None):
    """Events inside every circle, or their total weight, shape (positions, radii)."""
    edges, sky = np.cos(np.radians(RADII)), np.asfortranarray(sky)
    counts = np.empty((len(POSITIONS), len(RADII)))
    for i, centre in enumerate(POSITIONS):
        closeness = sky @ centre
        if weight is None:
            counts[i] = [np.count_nonzero(closeness >= edge) for edge in edges]
        else:
            counts[i] = weight_inside(closeness, edges, weight)
    return counts


@lru_cache(maxsize=1)
def expected_share():
    """The share of an even sky's events that belongs in every circle. Worked out once."""
    fine = sky_grid(100_000)
    weight = np.interp(fine[:, 2], SIN_GRID, COVERAGE)
    weight /= weight.sum()
    edges = np.cos(np.radians(RADII))
    share = np.empty((len(POSITIONS), len(RADII)))
    for i, centre in enumerate(POSITIONS):
        closeness = fine @ centre
        share[i] = [weight[closeness >= edge].sum() for edge in edges]
    return share


def scan(sky, weight=None):
    """Li-Ma score of every circle. Circles emptier than expected score 0."""
    weight = None if weight is None else even_out(weight)
    n, N = count_inside(sky, weight), len(sky)
    b = N * expected_share()
    score = np.sqrt(np.maximum(0, 2 * (xlogy(n, n / b) + xlogy(N - n, (N - n) / (N - b)))))
    return np.where(n > b, score, 0)


def scan_scores(job):
    """The best score of one simulated sky: as built, and widened."""
    score = scan(make_sky(job))
    return score[:, AS_BUILT].max(), score[:, ~AS_BUILT].max()


# --- Exposure-corrected DBSCAN ------------------------------------------------------------------
EPS = np.array([10, 15, 20, 25, 30, 45, 60])    # the first four are as built, the others widened
EPS_AS_BUILT = EPS <= 25


def flatten(sky):
    """Stretch declination so that an even sky, seen by Auger, becomes uniform."""
    ra, dec = to_radec(sky)
    z = 2 * np.interp(np.sin(np.radians(dec)), SIN_GRID, MIDDLE) - 1
    return to_unit(ra, np.degrees(np.arcsin(np.clip(z, -1, 1))))


def crowded(n, eps, quantile=0.99):
    """minPts: one more than the neighbour count that luck stays at or below 99% of the time."""
    return int(binom.ppf(quantile, n - 1, (1 - np.cos(np.radians(eps))) / 2)) + 1


def count_neighbours(flat, eps=EPS, block=8, weight=None):
    """Events within each radius of every event, itself included, or their total weight.

    Shape (events, radii). The radii go from small to large.
    """
    points = flat.astype("float32")
    columns, edges = np.ascontiguousarray(points.T), np.cos(np.radians(eps)).astype("float32")
    counts = np.empty((len(points), len(edges)), int if weight is None else float)
    for i in range(0, len(points), block):
        for j, closeness in enumerate(points[i:i + block] @ columns):
            if weight is None:
                counts[i + j] = [np.count_nonzero(closeness >= edge) for edge in edges]
            else:
                counts[i + j] = weight_inside(closeness, edges, weight)
    return counts


def dbscan(flat, eps, core, block=64):
    """DBSCAN labels, given which events are core points. Noise is -1.

    Gives scikit-learn's labels, but never stores the list of neighbours. With 32,187 events and
    wide circles that list needs gigabytes.
    """
    points, edge = flat.astype("float32"), np.float32(np.cos(np.radians(eps)))
    labels, free, cluster = np.full(len(points), -1), np.arange(len(points)), 0
    for seed in np.flatnonzero(core):
        if labels[seed] >= 0:
            continue
        labels[seed] = cluster
        free, queue = free[labels[free] < 0], [np.array([seed])]
        while queue and len(free):
            now = queue.pop()
            if len(now) > block:
                queue.append(now[block:])
                now = now[:block]
            reached = (points[free] @ points[now].T >= edge).any(axis=1)
            new, free = free[reached], free[~reached]
            labels[new] = cluster
            if core[new].any():
                queue.append(new[core[new]])    # only core points pass the cluster on
        cluster += 1
    return labels


def largest_clusters(sky, weight=None):
    """Events in the largest cluster, or their total weight, for every radius."""
    flat = flatten(sky)
    weight = None if weight is None else even_out(weight)
    counts = count_neighbours(flat, weight=weight)
    sizes = []
    for j, eps in enumerate(EPS):
        # half a step lower, so that a total weight of 244.9 counts as 245; whole counts are unaffected
        labels = dbscan(flat, eps, counts[:, j] >= crowded(len(flat), eps) - 0.5)
        sizes.append(np.bincount(labels + 1, weight, minlength=2)[1:].max())
    return np.array(sizes)


def dbscan_scores(job):
    return largest_clusters(make_sky(job))


# --- Exposure-corrected kNN ---------------------------------------------------------------------
KS = np.array([305, 611, 1222, 1832, 4714, 8047, 11928, 16093])     # the first four are as built
KS_AS_BUILT = KS <= 1832


def highest_density(sky, weight=None, ks=KS, block=8):
    """Highest density around any event, for each neighbour count k. 1 means as expected.

    The most crowded event is the one that reaches its k-th neighbour soonest. For each event I
    first check whether it can beat the best so far, and only then look up its k-th neighbour.
    With weights, the k-th neighbour is the one where the total weight of the neighbours reaches k,
    rounded as in DBSCAN.
    """
    points = flatten(sky).astype("float32")
    weight = None if weight is None else even_out(weight)
    heaviest = 1 if weight is None else weight.max()
    columns, best = np.ascontiguousarray(points.T), np.full(len(ks), -1, "float32")
    for i in range(0, len(points), block):
        for event, closeness in enumerate(points[i:i + block] @ columns, start=i):
            for j, k in enumerate(ks):
                if np.count_nonzero(closeness > best[j]) * heaviest <= k:       # the event itself counts as one
                    continue
                if weight is None:
                    best[j] = np.partition(closeness, len(closeness) - k - 1)[len(closeness) - k - 1]
                    continue
                near = np.flatnonzero(closeness > best[j])
                if weight[near].sum() - weight[event] >= k - 0.5:
                    near = near[np.argsort(-closeness[near])]
                    total = np.cumsum(weight[near]) - weight[event]     # the event itself is not a neighbour
                    best[j] = closeness[near[np.argmax(total >= k - 0.5)]]
    return ks / (len(points) * (1 - best.astype(float)) / 2)


def knn_scores(job):
    return highest_density(make_sky(job))


# --- All searches on the same sky, for notebook 08 ----------------------------------------------
# The columns that all_scores returns, for each search
COLUMNS = {
    "Circle scan, as built": [0],
    "Circle scan, widened": [1],
    "Corrected DBSCAN, as built": [2, 3, 4, 5],
    "Corrected DBSCAN, widened": [6, 7, 8],
    "Corrected kNN, as built": [9, 10, 11, 12],
    "Corrected kNN, widened": [13, 14, 15, 16],
}
RAYLEIGH = 17                                   # the last column is the strength from the Rayleigh test


def neighbours_for(n):
    """The neighbour counts that keep kNN's reach on the sky when there are n events."""
    return np.round(KS * n / N_EVENTS).astype(int)


def all_scores(job):
    """Every score of one simulated sky, in the order of COLUMNS, then the Rayleigh strength."""
    sky = make_sky(job)
    circles = scan(sky)
    return np.concatenate([
        [circles[:, AS_BUILT].max(), circles[:, ~AS_BUILT].max()],
        largest_clusters(sky),
        highest_density(sky, ks=neighbours_for(len(sky))),
        [rayleigh(to_radec(sky)[0])[0]],
    ])
