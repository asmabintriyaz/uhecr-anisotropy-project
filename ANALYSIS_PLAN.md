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

## Layer 2: predictions

Written on 30 December 2026, before any hotspot method was run on a sky with a dipole and before the real event list was opened for analysis. The only trial before this was the Rayleigh test on 300 simulated skies per event count.

**Case:** a 6.5% dipole hidden in simulated skies of 32,187 events. Found means a corrected p-value of 0.05 or less.

These are Asma's predictions, in Asma's own words.

As built, out of 100 dipoles:

- Circle scan: 60 because a 30° circle catches part of the fuller side, but the extra is only a few times bigger than luck, and the scan tries so many circles that luck scores high too.
- DBSCAN: 75 because its rule for "crowded" sits just above what luck gives, so a small boost on the fuller side could push lots of dots over the line and join them into one big cluster.
- kNN: 10 because 150 neighbours reach only about 8°, and there the dipole adds about 10 dots while luck wobbles by about 12.

Widened:

- Circle scan: 97 because a 90° circle covers half the sky, which is the same shape as the dipole.
- DBSCAN: 95 because wider circles hold more dots, so luck matters less and the fuller side stands out.
- kNN: 90 because thousands of neighbours smooth out the luck, but it still judges the sky by its single most crowded spot.

Closest to the Rayleigh test: the widened circle scan.

**Definition of "as built" for kNN, settled on 30 December 2026 after the predictions above and before any run:** it keeps Layer 1's reach on the sky, not its neighbour counts. The counts grow with the number of events, so 150 of 2,635 becomes about 1,830 of 32,187, a reach of about 28 degrees. The circle scan and DBSCAN also keep their sizes in degrees. The first kNN prediction (10) assumed 150 neighbours, because the method had been described to Asma unclearly.

Revised kNN prediction, as built: 55 out of 100, because the dipole adds almost 3 wobbles at its busiest spot, but luck's best spot in the whole sky often gets close to that too.

For comparison, these are the guesses of Claude, the AI assistant, from arithmetic only. Asma saw them after giving all the predictions above.

| Method | Asma, as built | Claude, as built | Asma, widened | Claude, widened |
|---|---|---|---|---|
| Circle scan | 60 | 45 | 97 | 99 |
| Corrected DBSCAN | 75 | 85 | 95 | 90 |
| Corrected kNN | 55 | 65 | 90 | 97 |

## Layer 2: settings

The published result was known when these were chosen, including the dipole's strength and direction.

| Choice | Value | Reason |
|---|---|---|
| Events | All 32,187, no energy cuts | The public file has no energies |
| Circle scan, as built | Radii 3 to 30 deg in steps of 3, same positions as Layer 1 | Layer 1 without its energy cuts |
| Circle scan, widened | 45, 60, 75 and 90 deg | 90 deg is half the sky, the widest useful circle |
| DBSCAN, as built | 10, 15, 20 and 25 deg, with Layer 1's rule for minPts | Unchanged |
| DBSCAN, widened | 30, 45 and 60 deg, same rule for minPts | Wider circles may join the whole sky into one cluster; to be checked on simulated skies |
| kNN, as built | k = 305, 611, 1,222 and 1,832 | Layer 1's 25, 50, 100 and 150, scaled to 32,187 events |
| kNN, widened | k = 4,714, 8,047, 11,928 and 16,093 | Expected to reach 45, 60, 75 and 90 deg on an even sky |
| Dipole strengths | 2, 4, 6.5, 10 and 15% | Weak to strong, around the published 6.5% |
| Dipole direction | RA 100 deg, Dec -24 deg | The published direction |
| Empty skies | 1,000 for p-values and 1,000 others for false alarms | As in Layer 1 |
| Dipole skies | 1,000 at 6.5%, 200 at each other strength | The main case is measured most precisely |
| Fewer events | 6.5% with 2,635, 8,000 and 16,000 events, 200 skies each | Shows what more data buys |
| Found | Corrected p-value of 0.05 or less | As in Layer 1 |

- **As built and widened are separate methods,** each with its own corrected p-value.
- **First gate:** on the real file, the weighted Rayleigh test must give a strength of 4.6 to 4.8% and a direction of 95 to 105 deg. If not, nothing else is run on the real sky until the mistake is found.
- **Coverage:** one curve from geometry, up to 80 deg from overhead. The 2017 paper says the array catches every shower above 4 EeV in that range.
- **Coverage accuracy, settled on 30 December 2026 before any test on the real sky:** a mistake in the coverage may fake a north-south dipole of at most 0.5%. That is less than half of what luck gives (1.3%) and about a fifth of the north-south part of the published dipole (2.6%). The known error left is the rounding of the latitude, about 0.3%.
- **To stay within it:** the event weights are always used on the real sky, because the paper says that ignoring the tilt of the array fakes 0.4%. The simulated skies for Layer 2 also correct a shift of about 0.03 deg in Layer 1's `fake_sky`, which fakes about 0.3%.
- **Changes:** settings may change after tests on simulated skies. Every change is listed here, with its reason, before the real run.
- **How the weights are used, settled on 30 December 2026 before any hotspot method was run on the real sky:** the weights are scaled to average 1, and each search adds up weights instead of counting events. DBSCAN and kNN round a total weight to the nearest whole event when they compare it with minPts or k. The empty skies have no weights, so there they still count events.
- **Settings final, 30 December 2026:** after the tests on simulated skies, every setting in the table above stays as it was. Each search is run once on the real sky with these settings.

### Change to the order: the real sky was searched before this plan was public

On 30 December 2026, Asma ran the three searches on the real sky by mistake before the last changes to this plan were on GitHub.

- **Already public before the run:** the search settings, the rule that the event weights are always used, the coverage rule and the predictions for simulated skies.
- **Not public before the run:** the two points above on how the weights are used and that the settings are final, and the code that adds up weights (`src/dipole.py`). They were written before the run, but nothing public proves it.
- **Never written down:** which searches were expected to notice the real dipole, so there are no predictions for the real sky.
- **No distance limit:** no rule said how close the best circle must be to count as locating the dipole. A limit of 30 deg had been suggested, but it was not recorded. Both best circles are further away than that, at 38 and 32 deg, so neither is called a location.
- **Nothing was changed after the run.** Claude repeated it once with the same code and settings to check the numbers, and got the same results.

### Notebook 08: details settled before the simulations were run

Written on 30 December 2026, after the run on the real sky.

- **Fewer events:** luck is bigger with fewer events, so each number of events gets its own 1,000 empty skies for the p-values. The neighbour counts of kNN shrink with the number of events, so that it keeps its reach. With 2,635 events, the as-built counts are Layer 1's 25, 50, 100 and 150 again.
- **Comparison:** the Rayleigh test from notebook 06 runs on the same skies. It is made for dipoles, so it shows how well a search could do. Its p-value comes from its formula.
- **Already seen:** to check how far the scan's best circle usually lands from the dipole, Claude ran the circle scan on 200 other skies with a 6.5% dipole, and saw how many it found. Nothing was changed because of it, and those skies are not used.
- **The skies are scored once,** by `scripts/run_dipole_simulations.py`, and reported whatever they show.

## Layers

1. Hotspot: Auger, E >= 32 EeV, 2,635 events
2. Dipole: Auger, E >= 8 EeV, about 30,000 events (Science 357, 1266, 2017)
3. North: Telescope Array, E > 57 EeV, 72 events (arXiv:1404.5890)
4. Learned detector: trained on simulated skies only
5. Full sky: exploratory Auger + TA map, not used for significance claims

Settings for each layer are fixed and committed before its real-sky run.