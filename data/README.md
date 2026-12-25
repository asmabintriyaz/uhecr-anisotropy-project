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
