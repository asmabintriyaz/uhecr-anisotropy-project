"""Figure style, sky maps and saving. White background, so figures print cleanly."""
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np

FIGURES = Path(__file__).resolve().parents[1] / "reports" / "figures"

INK, MUTED, GRID = "#191919", "#666666", "#e7e7e7"
BLUE, ORANGE, AQUA = "#257de0", "#f47230", "#00b894"      # use in this order

IEEE_COLUMN = 3.5       # inches: one column of an IEEE page
IEEE_PAGE = 7.16        # inches: both columns


def use_style():
    plt.rcParams.update({
        "figure.facecolor": "white", "axes.facecolor": "white", "figure.dpi": 130,
        "font.size": 8, "axes.titlesize": 9, "axes.labelsize": 8, "legend.fontsize": 7,
        "text.color": INK, "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": MUTED,
        "axes.edgecolor": "#c2c2c2", "axes.spines.top": False, "axes.spines.right": False,
        "axes.grid": True, "axes.axisbelow": True, "grid.color": GRID, "grid.linewidth": 0.6,
        "lines.linewidth": 1.6, "legend.frameon": False,
        "axes.prop_cycle": plt.cycler(color=[BLUE, ORANGE, AQUA]),
        "pdf.fonttype": 42,     # embeds real fonts, which IEEE requires
    })


def _lon(ra_deg):
    """RA to map longitude. RA 180 sits in the centre and RA grows to the left, as on the sky."""
    return np.radians(180 - np.asarray(ra_deg, dtype=float) % 360)


def sky_axes(width=IEEE_PAGE, title=None):
    """An empty all-sky map (Mollweide, equatorial coordinates). Returns fig, ax."""
    fig = plt.figure(figsize=(width, width * 0.55))
    ax = fig.add_subplot(projection="mollweide")
    ra_ticks = np.arange(300, 0, -60)
    ax.set_xticks(_lon(ra_ticks), [""] * len(ra_ticks))
    for t in ra_ticks:      # labels go in the empty north, where no event can cover them
        ax.text(_lon(t), np.radians(52), f"{t}°", ha="center", va="center", color=MUTED, fontsize=7,
                bbox=dict(facecolor="white", edgecolor="none", pad=1))
    ax.set_yticks(np.radians([-60, -30, 0, 30, 60]))
    ax.set_xlabel("Right ascension (top) and declination (left)")
    if title:
        ax.set_title(title, pad=12)
    return fig, ax


def plot_events(ax, ra_deg, dec_deg, values=None, size=4, color=BLUE, label=None, colorbar_label=None):
    """Scatter events on a sky map. Pass values to colour them light to dark."""
    if values is None:
        return ax.scatter(_lon(ra_deg), np.radians(dec_deg), s=size, color=color, lw=0, alpha=0.7, label=label)
    from matplotlib.colors import LinearSegmentedColormap
    blues = LinearSegmentedColormap.from_list("blues", ["#84b9f3", "#257de0", "#0e3d7e"])
    points = ax.scatter(_lon(ra_deg), np.radians(dec_deg), s=size, c=values, cmap=blues, lw=0, label=label)
    ax.figure.colorbar(points, ax=ax, shrink=0.6, pad=0.04, label=colorbar_label)
    return points


def plot_circle(ax, ra_deg, dec_deg, radius_deg, color=ORANGE, label=None):
    """Draw a circle of fixed angular radius, correctly stretched by the projection."""
    from src.sphere import to_radec, to_unit
    centre = to_unit(ra_deg, dec_deg)[0]
    helper = [0, 0, 1] if abs(centre[2]) < 0.9 else [1, 0, 0]
    u = np.cross(centre, helper); u /= np.linalg.norm(u)
    v = np.cross(centre, u)
    t, r = np.linspace(0, 2 * np.pi, 361)[:, None], np.radians(radius_deg)
    ra, dec = to_radec(np.cos(r) * centre + np.sin(r) * (np.cos(t) * u + np.sin(t) * v))
    lon = _lon(ra)
    lon[1:][np.abs(np.diff(lon)) > np.pi] = np.nan      # no line across the map at the edge
    ax.plot(lon, np.radians(dec), color=color, label=label)


def save(fig, name):
    """Write reports/figures/<name>.pdf for the paper and .png for the README and site."""
    FIGURES.mkdir(parents=True, exist_ok=True)
    for ext in ("pdf", "png"):
        fig.savefig(FIGURES / f"{name}.{ext}", dpi=300, bbox_inches="tight")
