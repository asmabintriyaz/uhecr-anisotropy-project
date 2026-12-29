# Analysis plan

These choices are fixed and committed before notebook 03 is run on the real sky.

## What this can and cannot claim

The Centaurus excess is already published, so this is not a blind search. The test is whether each method recovers a known signal, and how strong a signal each one needs.

Already seen before this plan was written: the team project's results, the pair counts in notebook 01, and the event counts inside Auger's two published circles in notebook 02.

Seen after this plan was first committed, and before the full real-sky run: the team's DBSCAN was run on the real sky while the baseline was being rebuilt. Its 15 cluster sizes match the team's exactly. Its corrected p-value was about 0.21, 0.06 or 0.03, depending on which simulated skies it was compared with (the team's smoothed ones, shuffled real declinations, or this project's geometry-based ones). The baseline settings were already fixed, and nothing was changed as a result. No other method had been run on the real sky.

## Layer 1 settings

| Choice | Final | Reason |
|---|---|---|
| Circle scan: energy thresholds | 32 to 80 EeV in steps of 3 | Auger's range, with a coarser step to save time |
| Circle scan: radii | 3 to 30 deg in steps of 3 | Auger's range is 1 to 30 deg |
| Circle scan: sky positions | about 3,400, roughly 3 deg apart | Much smaller than the 15 to 30 deg scales of interest |
| Circle scan: statistic | Largest Li-Ma significance anywhere in the scan | Same statistic as Auger |
| DBSCAN baseline | The team's 15 settings on all events, unchanged | Tests the original method as it was |
| Exposure correction | Declination rescaled so an isotropic sky becomes uniform | Lets standard methods run without seeing the detector's coverage |
| Corrected DBSCAN, HDBSCAN and kNN: energy thresholds | 32, 40 and 50 EeV | The team's thresholds, chosen before this analysis |
| Corrected DBSCAN, HDBSCAN and kNN: other settings | Tuned on simulated skies only, then added here before the real run | Avoids tuning on the real sky |
| Isotropic skies | 1,000 | Smallest possible p-value is about 0.001 |
| Planted events | 30, 60, 90, 120 and 180, all at E >= 38 EeV | Covers weak to strong; about 90 at 15 deg matches the Centaurus A count |
| Planted spread | 5, 10, 15 and 20 deg | Compact to broad |
| Planted positions | Random, following the exposure | Power should not depend on one part of the sky |
| Skies per combination | 100 | Gives an uncertainty of at most about 5 percentage points |
| False-alarm rate | 5%, after correcting for every setting a method tries | Same rule for every method |
| Random seed | 47 | Reproducibility |

The scan steps include 38 and 41 EeV, and 24 and 27 deg, which are the published best values. A step of 3 from 32 EeV and from 3 deg gives these, but the published values were known when the steps were chosen.

### Settings tuned on simulated skies

Added on 26 December 2026, before the full real-sky run.

| Choice | Final | Reason |
|---|---|---|
| Corrected DBSCAN: radii | 10, 15, 20 and 25 deg | The team's scales without 30 deg |
| Corrected DBSCAN: minPts | Just above the 99th percentile of the neighbour count expected by chance | A spot this crowded happens by luck about 1% of the time |
| Corrected HDBSCAN | min_cluster_size 25, min_samples 40 | Chosen by tuning |
| Corrected HDBSCAN: score | How overfull the best cluster's circle is, in standard deviations | Cluster size separated planted skies from empty ones poorly |
| Corrected kNN | k = 25, 50, 100 and 150; the score is the highest density around any event | Reaches the 15 to 30 deg scales of interest, which the team's k = 5 to 20 did not |

These were chosen with an exploratory script that was not kept. `scripts/tune.py` was written afterwards to check them on new simulated skies. Its results are in `reports/tuning.csv`. The settings were not changed after it ran, whatever it showed.

### How results are judged

- **One p-value per method.** Each setting's score is compared with 1,000 isotropic skies. The smallest p-value over the method's settings is then corrected by giving every isotropic sky the same choice (min-p method). `corrected_p` in `src/methods.py` does this.
- **Detected** means a corrected p-value of 0.05 or less.
- **False alarms** are counted on 1,000 further isotropic skies, not the 1,000 used to set the p-values.
- **Every method sees the same planted skies.** The headline comparison is 90 planted events with a 15 deg spread.
- **Threshold for each method:** the smallest planted count from which it detects at least 80% of skies.
- **Choice of simulated sky:** the team's DBSCAN is also compared with shuffled and smoothed declinations. This is a robustness check, and the geometry-based result is the main one.

## Exposure model check

Passed in notebook 02: expected counts agree with the published values to within 0.4 events. No tolerance was fixed before the check.

## Changes after the first real-sky run

The search settings and the rules for judging results have not changed. One check was added to notebook 04 after its results were seen: the comparison of simulated skies now shows how far each p-value moves when the skies are redrawn, and repeats the geometry-based test with a second set of 1,000 skies. It was added because the geometry-based p-value (0.035) looked borderline, and it is.

## Retest of the Centaurus-like case

Written on 26 December 2026, before the retest is run.

**Why:** the team's DBSCAN detected 41 of 100 Centaurus-like hotspots, while the team report found only 23% (10 deg) and 17% (20 deg) for 80 events, from 30 skies each. An exploratory check with 200 other skies at 90 events and 15 deg gave 32% for the team's DBSCAN. No other method was scored in that check. So this retest was decided after seeing results.

| Choice | Fixed value |
|---|---|
| Case | 90 events at E >= 38 EeV, 15 deg spread, made the same way as before |
| New skies | 1,000, run once, with no skies added or removed afterwards |
| Why 1,000 | The 95% interval is at most about 3 points either side |
| Methods | All five, unchanged, on the same 1,000 skies |
| Seeds | [47, 4, 0] to [47, 4, 999], not used before |
| Detected | Corrected p-value of 0.05 or less, against the same 1,000 isotropic skies as before |

**Reporting:** the 1,000 new skies are the main result for this case, whatever they show. The first 100 skies are reported separately and never pooled with them. The 200 exploratory skies are not used as a result. The other 19 combinations keep their 100 skies each.

**After the run:** done once, as planned, on 26 December 2026. The results are in section 3 of notebook 04.

## Which fix mattered most (notebook 05)

Written on 29 December 2026, before any of these combinations were scored on skies with a hotspot. Only the running time was checked, on six empty skies.

**Why:** corrected DBSCAN detects 970 of 1,000 Centaurus-like hotspots and the team's DBSCAN 304, but several things were changed at once. This test takes them apart. It was planned after seeing those two results.

| Fix | Off (team) | On (corrected) |
|---|---|---|
| Evening out the sky | Original positions | Declinations rescaled by the exposure |
| Energy cuts | All events (32 EeV and up) | 32, 40 and 50 EeV |
| Cluster settings | The team's 5 radii with 3 minPts each | 4 radii (10 to 25 deg), minPts just above the 99th percentile expected by chance on an even sky |

- **Combinations:** all 8 ways to switch the three fixes on and off. All off is the team's DBSCAN and all on is corrected DBSCAN.
- **The team's minPts with energy cuts:** scaled by the share of events left and rounded, because the team's numbers were set for all 2,635 events. This is a new choice. It affects two of the eight combinations.
- **The new minPts without evening out:** left as they are, although they assume an even sky. That mismatch is part of what the test measures.
- **Cluster settings count as one fix.** The radii and minPts changed together, so this test cannot separate them.
- **Skies:** the same ones as in notebook 04. 1,000 empty skies set the p-values, 1,000 others count false alarms, and the 1,000 retest skies (90 events, 15 deg) measure detection. The real sky is not used.
- **Detected** means a corrected p-value of 0.05 or less, as before.
- **Check before reading any result:** all off must give 304 and all on must give 970, exactly.
- **Main result:** the average effect of each fix, which is the change in detection rate from switching it on, averaged over the four combinations of the other two.
- **Also reported:** all 8 detection and false-alarm rates, each fix added alone to the team's version, and each fix removed alone from the corrected version.
- **Uncertainty:** 95% ranges from 10,000 paired bootstrap redraws of the 1,000 skies.
- **Mattered most** means the largest average effect, if the 95% range of its lead over the second largest does not include zero. Otherwise it is a tie. If a fix helps in some combinations and hurts in others, that is reported alongside the average.
- **Limit:** the answer is for this one kind of hotspot, and for DBSCAN only.

## Layers

1. Hotspot: Auger, E >= 32 EeV, 2,635 events
2. Dipole: Auger, E >= 8 EeV, about 30,000 events (Science 357, 1266, 2017)
3. North: Telescope Array, E > 57 EeV, 72 events (arXiv:1404.5890)
4. Learned detector: trained on simulated skies only
5. Full sky: exploratory Auger + TA map, not used for significance claims

Settings for each layer are fixed and committed before its real-sky run.