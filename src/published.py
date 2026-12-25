"""Published numbers, kept in one place so they are never mistaken for our own results.

Source for all values: The Pierre Auger Collaboration, Astrophys. J. 935, 170 (2022),
arXiv:2206.13492. Check each one against the paper before citing it.
"""

N_EVENTS = 2635
N_VERTICAL = 2040               # zenith below 60 deg
N_INCLINED = 595                # zenith 60 to 80 deg
EXPOSURE_VERTICAL = 95_700      # km^2 sr yr
EXPOSURE_INCLINED = 26_300      # km^2 sr yr

# Strongest excess in the all-sky blind search
BLIND_SEARCH = dict(energy_eev=41, radius_deg=24, ra_deg=196.3, dec_deg=-46.6,
                    n_obs=153, n_exp=97.7, p_post_trial=0.03)

# Search centred on Centaurus A
CENTAURUS_A = dict(energy_eev=38, radius_deg=27, ra_deg=201.4, dec_deg=-43.0,
                   n_obs=215, n_exp=152.0, p_post_trial=4.5e-5)
