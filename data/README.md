# Data

Run `python data/download.py` from the repository root. It saves `data/raw/AugerApJS2022_Yr_JD_UTC_Th_Ph_RA_Dec_E_Expo.dat`.

If the download is blocked, get the zip from https://zenodo.org/records/6759610 in a browser, then run:

```
python data/download.py --zip path/to/the.zip
```

## Licence

The Zenodo record states two licences: CC BY 4.0 in its rights field and CC BY-SA 4.0 in its disclaimer. This project follows the stricter one, CC BY-SA 4.0. The data is credited to the Pierre Auger Collaboration and is not redistributed here.

## Columns

| File | In `load_events()` | Meaning | Unit |
|---|---|---|---|
| Yr, JD | not kept | year and day of year, for a day starting at noon UTC | |
| UTC | `utc`, `time` | event time; also a unique event ID | s |
| Th, Ph | `zenith_deg`, `azimuth_deg` | direction at the detector (azimuth from East towards North) | deg |
| RA, Dec | `ra_deg`, `dec_deg` | direction on the sky | deg |
| E | `energy_eev` | energy | EeV |
| Expo | `cum_exposure` | exposure collected up to that event | km² sr yr |

The day and azimuth conventions are not documented in the file. They were worked out in the team project's EDA.

## Layer 2: the dipole events

Run `python data/download.py --dipole`. It saves `data/raw/Arrival_directions_8EeV_Science_2017.dat` (1.6 MB) from [Auger's public data page](https://www.auger.org/science/public-data/data-and-tables): 32,187 events of 8 EeV or more, from 2004 to August 2016. The licence is CC BY-SA 4.0. The file asks users to cite The Pierre Auger Collaboration, *Science* 357, 1266 (2017), [doi:10.1126/science.aan4338](https://doi.org/10.1126/science.aan4338).

The columns, in order, are year, day, declination, right ascension, local azimuth, weight and UTC time. In `load_dipole_events()` they are `year`, `day`, `dec_deg`, `ra_deg`, `azimuth_deg`, `weight` and `utc`, plus `time`. There are no energies.
