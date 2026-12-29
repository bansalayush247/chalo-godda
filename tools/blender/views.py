"""Cuts the photographs that hang in shops and run on their televisions out of panoramas: python tools/blender/views.py

Run portraits.mjs first.

The panoramas are in the public domain (CC0), from Poly Haven. Needs numpy and Pillow.
"""
import json
import math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

from photos import FOLDER, get, save

HERE = Path(__file__).resolve().parent
# panorama, degrees to the side, degrees up, width of the view in degrees, brightness, colour
VIEWS = (
    ("symmetrical_garden", 4, 2, 62, 1.15, 1.25),
    ("lakeside_sunrise", 2, 2, 70, 0.92, 1.35),
    ("sterkspruit_falls", 96, 2, 58, 1.25, 1.35),
    ("sunny_rose_garden", -110, 2, 60, 1.15, 1.35),
    ("ivy_beach_sunrise", 26, 5, 74, 1.0, 1.4),
    ("alps_field", 0, 7, 70, 1.15, 1.3),
    ("small_harbour_sunset", 34, 3, 70, 0.92, 1.35),
    ("flower_road", 120, 1, 66, 1.2, 1.35),
)
SIZE = (768, 480)


def fetch(name):
    path = FOLDER / "views" / f"{name}.jpg"
    file = json.loads(get(f"https://api.polyhaven.com/files/{name}"))["tonemapped"]
    save((file["url"], path, file["md5"]))
    return path


def view(job):
    name, side, up, wide, light, colour = job
    sky = np.asarray(Image.open(fetch(name)).convert("RGB").resize((8192, 4096), Image.LANCZOS))
    w, h = SIZE[0] * 2, SIZE[1] * 2
    f = w / 2 / math.tan(math.radians(wide) / 2)
    x, y = np.meshgrid(np.arange(w) - w / 2 + 0.5, h / 2 - np.arange(h) - 0.5)
    a, e = math.radians(side), math.radians(up)
    fy, fz = y * math.cos(e) + f * math.sin(e), f * math.cos(e) - y * math.sin(e)
    lon, lat = np.arctan2(x, fz) + a, np.arctan2(fy, np.hypot(x, fz))
    u, v = ((lon / math.tau + 0.5) % 1 * 8192).astype(int) % 8192, np.clip(((0.5 - lat / math.pi) * 4096).astype(int), 0, 4095)
    out = Image.fromarray(sky[v, u]).resize(SIZE, Image.LANCZOS)
    return ImageEnhance.Color(ImageEnhance.Brightness(out).enhance(light)).enhance(colour)


if __name__ == "__main__":
    Image.MAX_IMAGE_PIXELS = 2 ** 28
    with ThreadPoolExecutor(4) as pool:
        parts = list(pool.map(view, VIEWS))
    sheet = Image.new("RGB", (SIZE[0] * 4, SIZE[1] * 2))
    for i, part in enumerate(parts):
        sheet.paste(part, (i % 4 * SIZE[0], i // 4 * SIZE[1]))
    sheet.save(HERE / "textures" / "views.jpg", quality=86)
    # The televisions show the views and, as newsreaders, the portraits.
    screens = Image.new("RGB", (1280, 640))
    screens.paste(sheet.resize((1280, 400), Image.LANCZOS), (0, 0))
    faces = Image.open(HERE / "textures" / "portraits.jpg").convert("RGB")
    screens.paste(faces.resize((768, 480), Image.LANCZOS).crop((0, 0, 768, 240)), (0, 400))
    screens.save(HERE.parents[1] / "public" / "street" / "screens.jpg", quality=84)
    print("views.jpg and screens.jpg")
