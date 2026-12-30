"""Fetches how high the buildings of Godda stand and where new ones were built. Usage: heights.py <raw_dir>

Google's Open Buildings 2.5D Temporal data (CC BY 4.0 / ODbL) reads both from satellite pictures, year by year up to 2023.
The town is cut out, moved onto the building outlines and kept as raw_dir/built.npz, one point for every two metres of the game.
It needs rasterio, which build_world.py does without.
"""
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.windows import from_bounds
from scipy import ndimage

BUCKET = "https://storage.googleapis.com/open-buildings-temporal-data/v1"
YEARS = (2022, 2023)
LAT0, LON0, KX, KZ = 24.82938, 87.21476, 101088.9, 110770.7
X0, X1, Z0, Z1 = -5000, 5000, -4480, 5720
BOX = (516640.0, 2740290.0, 526768.0, 2750616.0)
# The pictures lie this many metres north and west of the outlines; found by moving one over the other until they fit best.
OFF = (3.0, -3.0)


def year(y):
    """Presence and height of buildings in one year, half a metre a point, north up."""
    with urllib.request.urlopen(f"{BUCKET}/manifests/39_EPSG_32645_{y}_06_30.json", timeout=120) as r:
        listing = json.load(r)
    out = np.full((3, int((BOX[3] - BOX[1]) * 2), int((BOX[2] - BOX[0]) * 2)), np.nan, np.float32)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="2"):
        for source in (s for t in listing["tilesets"] for s in t["sources"]):
            at, size = source["affineTransform"], source["dimensions"]
            x0, y1 = at["translateX"], at["translateY"]
            cut = (max(x0, BOX[0]), max(y1 - size["height"] / 2, BOX[1]), min(x0 + size["width"] / 2, BOX[2]), min(y1, BOX[3]))
            if cut[0] >= cut[2] or cut[1] >= cut[3]:
                continue
            url = (listing["uriPrefix"] + source["uris"][0]).replace("gs://", "/vsicurl/https://storage.googleapis.com/")
            with rasterio.open(url) as f:
                part = f.read((1, 2, 3), window=from_bounds(*cut, f.transform)).astype(np.float32)
            part[part == -99] = np.nan
            i, j = int((BOX[3] - cut[3]) * 2), int((cut[0] - BOX[0]) * 2)
            view = out[:, i:i + part.shape[1], j:j + part.shape[2]]
            view[:] = np.where(np.isnan(view), part, view)
    return np.nan_to_num(out[1]), np.nan_to_num(out[2])


def main(raw):
    with ThreadPoolExecutor(len(YEARS)) as pool:
        years = list(pool.map(year, YEARS))
    high = np.mean([h for h, _ in years], 0)
    sure = np.min([p for _, p in years], 0)
    any_ = np.max([p for _, p in years], 0)
    gx, gz = np.meshgrid(np.arange(X0, X1) + 0.5, np.arange(Z0, Z1) + 0.5)
    ux, uy = Transformer.from_crs(4326, 32645, always_xy=True).transform(gx / KX + LON0, -gz / KZ + LAT0)
    at = [(BOX[3] - (uy + OFF[0])) * 2 - 0.5, (ux + OFF[1] - BOX[0]) * 2 - 0.5]
    here = lambda a: ndimage.map_coordinates(a, at, order=1, mode="nearest")
    high, sure, any_ = here(high), here(sure), here(any_)
    empty = any_ < 0.08
    half = lambda a: np.round(np.where(empty, 0, np.clip(a, 0, 255)).reshape((Z1 - Z0) // 2, 2, (X1 - X0) // 2, 2).mean((1, 3))).astype(np.uint8)
    np.savez_compressed(f"{raw}/built.npz", high=half(high * 4), sure=half(sure * 100), any=half(any_ * 100))
    print("built", high.shape, "built up", round(float((sure > 0.45).mean()), 4))


main(sys.argv[1])
