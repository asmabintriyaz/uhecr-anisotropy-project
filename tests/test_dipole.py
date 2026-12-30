"""Checks on the Layer 2 coverage and the Rayleigh test."""
import numpy as np

from src.dipole import COVERAGE, rayleigh
from src.simulate import SIN_GRID


def test_coverage_matches_the_paper():
    mean_cos = (COVERAGE * np.sqrt(1 - SIN_GRID**2)).sum()
    assert np.isclose(COVERAGE.sum(), 1) and round(mean_cos, 2) == 0.78


def test_rayleigh_on_known_skies():
    strength, direction = rayleigh(np.full(50, 100.0))
    assert np.isclose(strength, 2) and np.isclose(direction, 100)
    assert rayleigh(np.arange(0, 360, 10))[0] < 1e-9
    # a weight of 2 is the same as seeing the event twice
    assert np.allclose(rayleigh([10, 80, 200], [2, 1, 1]), rayleigh([10, 10, 80, 200]))


def test_same_job_gives_same_sky_and_batches_differ():
    from src.dipole import make_sky
    assert np.array_equal(make_sky(("empty", 3, 0, 500)), make_sky(("empty", 3, 0, 500)))
    assert not np.array_equal(make_sky(("empty", 3, 0, 500)), make_sky(("false alarm", 3, 0, 500)))
    assert make_sky(("dipole", 3, 0.065, 500)).shape == (500, 3)


def test_expected_share_matches_simulated_skies():
    from src.dipole import count_inside, even_sky, expected_share
    share = expected_share()
    seen = count_inside(even_sky(200_000, np.random.default_rng(1))) / 200_000
    wide = share[:, -1]                         # half the sky: small wobble, so a strict test
    assert np.abs(seen[:, -1] - wide).max() < 0.006


def test_dbscan_matches_scikit_learn():
    from sklearn.cluster import DBSCAN
    from src.dipole import count_neighbours, crowded, dbscan, flatten, make_sky
    flat = flatten(make_sky(("dipole", 1, 0.15, 4000)))
    for eps in (10, 25, 45):
        core = count_neighbours(flat, [eps])[:, 0] >= crowded(4000, eps)
        chord = 2 * np.sin(np.radians(eps) / 2)
        expected = DBSCAN(eps=chord, min_samples=crowded(4000, eps)).fit_predict(flat)
        assert np.array_equal(dbscan(flat, eps, core), expected)


def test_knn_matches_scikit_learn():
    from sklearn.neighbors import NearestNeighbors
    from src.dipole import flatten, highest_density, make_sky
    sky, ks = make_sky(("dipole", 2, 0.15, 3000)), np.array([30, 170, 750, 1500])
    flat = flatten(sky)
    distance = NearestNeighbors(n_neighbors=ks.max() + 1).fit(flat).kneighbors(flat)[0]
    expected = [(k / (len(flat) * distance[:, k] ** 2 / 4)).max() for k in ks]
    assert np.allclose(highest_density(sky, ks=ks), expected, rtol=1e-4)


def test_equal_weights_change_nothing():
    from src.dipole import highest_density, largest_clusters, make_sky, scan
    sky = make_sky(("dipole", 3, 0.15, 3000))
    same = np.full(3000, 0.7)                   # only the differences between weights should matter
    assert np.allclose(scan(sky, same), scan(sky))
    assert np.allclose(largest_clusters(sky, same), largest_clusters(sky))
    ks = np.array([30, 170, 750, 1500])
    assert np.allclose(highest_density(sky, same, ks=ks), highest_density(sky, ks=ks))


def test_weighted_counts_match_a_direct_sum():
    from src.dipole import POSITIONS, RADII, count_inside, count_neighbours, make_sky
    sky = make_sky(("empty", 4, 0, 1000))
    weight = np.random.default_rng(5).uniform(0.5, 1.5, 1000)
    circles = [((sky @ POSITIONS.T).T >= np.cos(np.radians(r))) @ weight for r in RADII]
    assert np.allclose(count_inside(sky, weight), np.column_stack(circles))
    points = sky.astype("float32")
    near = [(points @ points.T >= np.float32(np.cos(np.radians(e)))) @ weight for e in (10, 25, 45)]
    assert np.allclose(count_neighbours(sky, [10, 25, 45], weight=weight), np.column_stack(near), rtol=1e-3)


def test_weighted_knn_matches_a_full_sort():
    from src.dipole import even_out, flatten, highest_density, make_sky
    sky, ks = make_sky(("dipole", 5, 0.15, 1500)), np.array([30, 170, 750])
    weight = even_out(np.random.default_rng(6).uniform(0.5, 1.5, 1500))
    closeness = flatten(sky) @ flatten(sky).T
    np.fill_diagonal(closeness, 2)              # the event itself comes first, and is then skipped
    order = np.argsort(-closeness, axis=1)[:, 1:]
    total = np.cumsum(weight[order], axis=1)
    expected = []
    for k in ks:
        last = order[np.arange(1500), (total >= k - 0.5).argmax(axis=1)]
        expected.append((k / (1500 * (1 - closeness[np.arange(1500), last]) / 2)).max())
    assert np.allclose(highest_density(sky, weight, ks=ks), expected, rtol=1e-3)


def test_all_scores_match_the_separate_searches():
    from src.dipole import (COLUMNS, RAYLEIGH, all_scores, dbscan_scores, highest_density, make_sky,
                            neighbours_for, scan_scores)
    # with Layer 1's number of events, kNN gets Layer 1's neighbour counts back
    assert list(neighbours_for(2635)[:4]) == [25, 50, 100, 150]
    job = ("dipole", 6, 0.15, 2635)
    row = all_scores(job)
    assert sorted(sum(COLUMNS.values(), [])) == list(range(RAYLEIGH)) and len(row) == RAYLEIGH + 1
    assert np.allclose(row[:2], scan_scores(job)) and np.allclose(row[2:9], dbscan_scores(job))
    assert np.allclose(row[9:17], highest_density(make_sky(job), ks=neighbours_for(2635)))
