# Analysis plan

Fill this in and commit it **before** running notebook 03 on the real sky. The commit date shows the choices were not tuned to the answer.

**What this can and cannot claim.** The Centaurus excess is already published, and the team project already looked at this data. This is therefore not a blind search. The test is whether each method recovers a known signal, and how strong a signal each one needs.

| Choice | Proposed | Final | Reason |
|---|---|---|---|
| Energy thresholds scanned | 32 to 80 EeV (Auger's range); step to decide | | |
| Circle radii scanned | 1 to 30 deg (Auger's range); step to decide | | |
| Number of sky positions | to decide after timing one sky | | |
| Isotropic skies | at least 1,000 | | |
| DBSCAN baseline | the team's 15 settings, unchanged | | |
| Exposure-corrected methods and settings | to decide in notebook 02 | | |
| Injected excess: number of events | to decide; include about 55, close to the published excess (153 observed, 97.7 expected) | | |
| Injected excess: spread | to decide; include a broad one near 20 deg | | |
| False-alarm rate for every power curve | 5%, after correcting for the full search | | |
| Tolerance for matching Auger's published counts | to decide | | |
| Random seed | 47 | | |

## Changes after the first real-sky run

Record the date, the change and the reason. "None" is a valid entry.

## Layers

1. Hotspot: Auger, E >= 32 EeV, 2,635 events
2. Dipole: Auger, E >= 8 EeV, about 30,000 events (Science 357, 1266, 2017)
3. North: Telescope Array, E > 57 EeV, 72 events (arXiv:1404.5890)
4. Learned detector: trained on simulated skies only
5. Full sky: exploratory Auger + TA map, not used for significance claims

Settings for each layer are fixed and committed before its real-sky run.