"""Generate original procedural print, window and CRT textures for the room."""

from PIL import Image, ImageDraw, ImageFont
from math import *
import numpy as np
import random as R
from pathlib import Path

R.seed(47)
rng = np.random.default_rng(42)
F = "/System/Library/Fonts/Supplemental/"
ink = "#112845"
cream = "#ffefc7"
red = "#e74524"


def start(w, h, col):
    global im, d
    im = Image.new("RGB", (w, h), col)
    d = ImageDraw.Draw(im)


def text(x, y, s, size, col=cream, font="Arial Bold", anchor="mm"):
    d.text((x, y), s, col, ImageFont.truetype(F + font + ".ttf", size), anchor=anchor)


def box(a, b, x, y, c, r=0):
    d.rounded_rectangle((a, b, x, y), r, c)


def dot(x, y, r, c):
    d.ellipse((x - r, y - r, x + r, y + r), c)


def poly(c, *xy):
    d.polygon(xy, c)


def save(file, grain=0):
    data = np.asarray(im).astype(float)
    if grain:
        data += rng.normal(0, grain, (*data.shape[:2], 1))
    folder = (
        "public/"
        if file in ("paper", "india", "ireland", "mumbai") or file.startswith("card")
        else "studio/prints/"
    )
    Image.fromarray(data.clip(0, 255).astype("uint8")).save(
        folder + file + ".webp", quality=94
    )


def gradient(colors, h):
    for y in range(h):
        k = y / h * (len(colors) - 1)
        a, b = colors[int(k) : int(k) + 2]
        color = tuple(round(i + (j - i) * (k % 1)) for i, j in zip(a, b))
        d.line((0, y, im.width, y), color)


def palm(x, y, s, col):
    for j in range(70):
        dot(x + s * j * j / 270, y + s * j * 3, 5 * s, col)
    for i in range(14):
        a = i * pi / 7
        pts = []
        for j in range(28):
            r = 27 - abs(j - 14) * 1.8
            w = (12 - abs(j - 14) * 0.79) * (1 if j < 14 else -1)
            pts.extend(
                (
                    x + s * (r * cos(a) * 4 - w * sin(a)),
                    y + s * (r * sin(a) * 3 + r * r / 14 + w * cos(a)),
                )
            )
        poly(col, *pts)


for key, s, col in [
    ("dns", "DNS first!", "#fff381"),
    ("roll", "Rollback?", "#ffaf8a"),
    ("route", "BOM ↔ DUB", "#fff49d"),
]:
    start(320, 240, col)
    text(160, 129, s, 56, ink, "Bradley Hand Bold")
    save(key)


# Fractal noise for sky and terrain
def noise(w, h):
    ans = np.zeros((h, w))
    for k in range(8):
        scale = 2**k
        grid = rng.normal(size=(scale * 4 + 1, scale * 5 + 1))
        x, y = np.meshgrid(
            np.linspace(0, scale * 5 - 0.01, w), np.linspace(0, scale * 4 - 0.01, h)
        )
        m = x.astype(int)
        n = y.astype(int)
        a = x % 1
        b = y % 1
        ans += (
            grid[n, m] * (1 - a) * (1 - b)
            + grid[n, m + 1] * a * (1 - b)
            + grid[n + 1, m] * (1 - a) * b
            + grid[n + 1, m + 1] * a * b
        ) * 0.65**k
    return ans


for mode in ["hill", "india", "eire"]:
    start(1600, 1000, cream)
    day = mode == "hill"
    rain = mode == "india"
    colors = (
        [(10, 83, 194), (79, 173, 249), (198, 234, 250)]
        if day
        else (
            [(24, 48, 89), (106, 136, 172), (233, 193, 157)]
            if rain
            else [(105, 130, 195), (255, 169, 120), (255, 223, 137)]
        )
    )
    gradient(colors, 650)
    clouds = noise(1600, 650)
    y, x = np.mgrid[0:650, 0:1600]
    c = np.clip((clouds - (0.68 if day else 0.12)) * 1.6, 0, 1)[:, :, None]
    sky = np.array(im)[:650] * (1 - 0.85 * c) + 0.85 * c * (
        np.array(
            [255, 255, 255] if day else ([62, 80, 119] if rain else [251, 170, 165])
        )
        + np.clip(clouds[:, :, None] * 14, -22, 30)
    )
    if mode == "eire":
        r = ((x - 724) ** 2 + (y - 515) ** 2) ** 0.5
        sky += np.exp(-r[:, :, None] / 190) * [112, 89, 44] + (r < 53)[:, :, None] * 100
    im.paste(Image.fromarray(sky.clip(0, 255).astype("uint8")))
    d = ImageDraw.Draw(im)
    if rain:
        for j in range(4):
            for x0 in range(-22, 1600, 58 + j * 25):
                w = R.randint(67, 145)
                h = R.randrange(335, 641) + 115 * j
                col = ["#667995", "#445a78", "#273e5c", "#172d46"][j]
                box(x0, h, x0 + w, 1000, col)
                box(x0 + 9, h - 19, x0 + w - 38, h, col)
                for a in range(x0 + 7, x0 + w - 7, 18):
                    for b in range(h + 14, 990, 30):
                        box(
                            a,
                            b,
                            a + 8,
                            b + 13,
                            "#ffbd6b" if R.random() < 0.2 else "#243857",
                        )
        palm(211, 588, 4, ink)
        palm(1295, 537, 4.2, ink)
    else:
        for j in range(4):
            heights = (
                595
                + j * 80
                + 66 * np.sin(np.arange(1600) / 270 + 2 * j)
                + np.cos(np.arange(1600) / 86) * 12
            )
            col = (
                ["#357eb0", "#5794a2", "#98c437", "#499014"]
                if day
                else ["#978797", "#506072", "#49604e", "#293e30"]
            )[j]
            d.polygon(
                [(x0, heights[x0]) for x0 in range(1600)] + [(1599, 1000), (0, 1000)],
                col,
            )
            if j == 2 and not day:
                for x0 in [270, 760, 803, 1124, 1305]:
                    h = heights[x0]
                    box(x0, h - 28, x0 + 58, h + 3, "#ffdda0")
                    poly(
                        ink,
                        x0 - 6,
                        h - 28,
                        x0 + 12,
                        h - 48,
                        x0 + 43,
                        h - 48,
                        x0 + 63,
                        h - 28,
                    )
                    box(x0 + 6, h - 18, x0 + 18, h - 4, ink)
            if j == 3 and not day:
                for x0 in range(1600):
                    dot(x0, heights[x0] - R.random() * 27, 15, col)
    save(mode, 4)
start(1200, 900, ink)
# Rasterize this original sky material at CRT resolution in Blender using a separate plane behind lettering.
for s, col in [
    ("nci", "#204890"),
    ("switch", ink),
    ("book", "#134439"),
    ("book2", "#821d20"),
    ("book3", "#d09243"),
    ("journal", "#263d50"),
]:
    start(580, 170, col)
    text(
        290,
        85,
        dict(
            nci="N C I    |    Dublin",
            switch="NET   •   08     GIGABIT",
            book="LINUX",
            book2="NETWORKS",
            book3="SYSTEMS",
            journal="GPU scheduling     /     MSc",
        )[s],
        62 if s != "journal" else 38,
    )
    save(s)
