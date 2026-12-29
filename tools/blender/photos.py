"""Fetches the photographed surfaces and scanned plants the street is made from: python tools/blender/photos.py

All of them are from Poly Haven and in the public domain (CC0). They are only needed to render the street again.
"""
import hashlib
import json
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

FOLDER = Path(__file__).resolve().parent / "photos"
SURFACES = (
    "asphalt_02 asphalt_04 dirt_floor sandy_gravel gravel_road white_plaster_02 worn_mossy_plasterwall painted_plaster_wall "
    "damaged_plaster red_brick_03 painted_metal_shutter rusty_metal_shutter worn_corrugated_iron concrete_wall_008 "
    "dirty_concrete clay_roof_tiles_02 tree_bark_03 chinese_hackberry_bark palm_tree_bark wood_peeling_paint_weathered"
).split()
PLANTS = "tree_small_02 jacaranda_tree island_tree_01 pachira_aquatica_01 weed_plant_02 grass_medium_01 grass_medium_02".split()
AGENT = {"User-Agent": "asset-fetch/1.0"}


def get(url):
    if not url.startswith(("https://api.polyhaven.com/", "https://dl.polyhaven.org/")):
        raise ValueError(f"unexpected address {url}")
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=300) as answer:
        return answer.read()


def wanted(name, plant):
    """The files of one thing: address, place and checksum."""
    listing = json.loads(get(f"https://api.polyhaven.com/files/{name}"))
    if not plant:
        for kind in ("Diffuse", "nor_gl", "Rough"):
            sizes = listing[kind]["1k"]
            file = sizes.get("jpg") or sizes["png"]
            yield file["url"], FOLDER / name / f"{kind}.{file['url'].rsplit('.', 1)[-1]}", file["md5"]
        return
    blend = listing["blend"]["1k"]["blend"]
    yield blend["url"], FOLDER / name / f"{name}.blend", blend["md5"]
    for path, file in blend["include"].items():
        if not re.fullmatch(r"[\w-][\w./-]*", path) or ".." in path:
            raise ValueError(f"unexpected path {path}")
        yield file["url"], FOLDER / name / path, file["md5"]


def save(job):
    url, path, checksum = job
    if path.exists() and hashlib.md5(path.read_bytes()).hexdigest() == checksum:
        return
    data = get(url)
    if hashlib.md5(data).hexdigest() != checksum:
        raise ValueError(f"{path.name} arrived damaged")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


if __name__ == "__main__":
    jobs = [job for name in SURFACES + PLANTS for job in wanted(name, name in PLANTS)]
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(save, jobs))
    print(f"{len(jobs)} files in {FOLDER}")
