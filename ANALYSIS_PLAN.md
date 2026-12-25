# Analysis plan

These choices are fixed and committed before notebook 03 is run on the real sky.

## What this can and cannot claim

The Centaurus excess is already published, so this is not a blind search. The test is whether each method recovers a known signal, and how strong a signal each one needs.

Already seen before this plan was written: the team project's results, the pair counts in notebook 01, and the event counts inside Auger's two published circles in notebook 02.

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

## Exposure model check

Passed in notebook 02: expected counts agree with the published values to within 0.4 events. No tolerance was fixed before the check.

## Changes after the first real-sky run

None so far.

## Layers

1. Hotspot: Auger, E >= 32 EeV, 2,635 events
2. Dipole: Auger, E >= 8 EeV, about 30,000 events (Science 357, 1266, 2017)
3. North: Telescope Array, E > 57 EeV, 72 events (arXiv:1404.5890)
4. Learned detector: trained on simulated skies only
5. Full sky: exploratory Auger + TA map, not used for significance claims

Settings for each layer are fixed and committed before its real-sky run.