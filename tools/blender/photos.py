"""Fetches the photographed surfaces, scanned plants and things, and the bodies and clothes the street is made from: python tools/blender/photos.py

All of them are in the public domain (CC0), from Poly Haven and MakeHuman. They are only needed to render the street again.
"""
import hashlib
import io
import json
import re
import tarfile
import urllib.request
import zipfile
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

FOLDER = Path(__file__).resolve().parent / "photos"
SURFACES = (
    "asphalt_02 asphalt_04 dirt_floor sandy_gravel gravel_road white_plaster_02 worn_mossy_plasterwall painted_plaster_wall "
    "damaged_plaster red_brick_03 painted_metal_shutter rusty_metal_shutter worn_corrugated_iron concrete_wall_008 "
    "dirty_concrete clay_roof_tiles_02 tree_bark_03 chinese_hackberry_bark palm_tree_bark wood_peeling_paint_weathered "
    "hessian_230 weathered_planks blue_painted_planks wood_table_worn rusty_metal_02 "
    "clay_floor_001 concrete_floor_worn_001 plywood terry_cloth wood_floor_worn "
    "metal_plate gravel_stones sandstone_blocks_08 concrete_pavement_02 brushed_concrete concrete_pavers "
    "grass_ground"
).split()
PLANTS = "tree_small_02 jacaranda_tree island_tree_01 pachira_aquatica_01 weed_plant_02 grass_medium_01 grass_medium_02".split()
THINGS = (
    "brass_pot_01 bananas food_apple_01 food_ginger_01 food_pomegranate_01 yellow_onion wicker_basket_01 plastic_crate_02 "
    "plastic_jerrycan power_box_01 BarberShopChair_01 Camera_01 Chandelier_01 Chandelier_03 Drill_01 Lantern_01 "
    "SchoolChair_01 Sofa_01 Television_01 Ukulele_01 WoodenTable_01 adjustable_wrench alarm_clock_01 all_purpose_cleaner "
    "bench_vice_01 bleach_bottle boombox brass_candleholders brass_diya_lantern brass_goblets brass_pan_01 brass_vase_01 "
    "brass_vase_02 carved_wooden_elephant cassette_player ceiling_fan cement_bag ceramic_vase_01 chess_set circuit_board "
    "classic_laptop combination_wrench croissant cross_pein_hammer dartboard desk_lamp_arm_01 filmstrip_projector_8mm "
    "fishermans_hat football gamepad garden_hose_wall_mounted_01 hand_plane_no4 hand_truck handsaw_wood "
    "hanging_industrial_lamp horse_statue_01 ladder_sectioned_01 lightbulb_led lubricant_spray magnifying_glass_01 "
    "mantel_clock_01 measuring_tape_01 medical_box metal_jug metal_office_desk metal_stool_01 metal_tool_chest "
    "metal_toolbox metal_trash_can mid_century_lounge_chair modern_ceiling_lamp_01 multi_cleaner_5_litre "
    "multi_cleaner_bottle oil_tin old_military_compressor old_tyre painted_wooden_bench painted_wooden_cabinet "
    "painted_wooden_chair_01 pipe_wrench planter_pot_clay plastic_bottle_gallon plastic_broom plastic_monobloc_chair_01 "
    "plastic_thermos pliers portable_generator potted_plant_01 potted_plant_02 potted_plant_04 retro_multimeter "
    "round_wooden_table_01 rubber_duck_toy rusted_wheel_rim_01 screwdriver security_camera_01 small_oil_can_01 "
    "spinning_wheel_01 spray_paint_bottles stationery_supplies tea_set_01 television_02 throw_pillows_01 tire_pump "
    "tool_cart vintage_crutches_01 vintage_electric_kettle vintage_grandfather_clock_01 vintage_microwave "
    "vintage_oil_lamp vintage_stapler vintage_suitcase vintage_telephone_wall_clock watering_can_metal_01 wheelchair_01 "
    "wicker_basket_02 wooden_crate_02 wooden_hammer_01 wooden_ladder wooden_stool_01"
).split()
HUMAN = (
    (
        "https://codeload.github.com/makehumancommunity/makehuman/tar.gz/a8bc2d54ff0ac92e78ff71431b1023eda42bf482",
        "09728acde91bcb254905448f0adfc5f18ce05c7d9d1cbfc595d3e8cbac081f1a",
        r"[^/]+/makehuman/data/((?:3dobjs|targets|rigs)/.+)",
    ),
    (
        "https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip",
        "b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107",
        r"((?:skins|eyes|eyebrows|eyelashes|hair/(?:short0[1-4]|braid01)|clothes/(?:shoes0[124]|male_casualsuit0[135]|male_elegantsuit01))/.+)",
    ),
    (
        "https://files.makehumancommunity.org/asset_packs/shirts01/shirts01_cc0.zip",
        "a5a723b0e84a109bb190fcfeac7f1de4138d875da3e30fe5b3340eac9f38bcd3",
        r"(clothes/toigo_fisherman_sweater/.+)",
    ),
)
SITES = ("https://api.polyhaven.com/", "https://dl.polyhaven.org/", "https://codeload.github.com/makehumancommunity/", "https://files.makehumancommunity.org/")
AGENT = {"User-Agent": "asset-fetch/1.0"}


def get(url):
    if not url.startswith(SITES):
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


def contents(data):
    """Names and readers of the files in an archive."""
    if data[:2] == b"PK":
        pack = zipfile.ZipFile(io.BytesIO(data))
        return [(i.filename, lambda i=i: pack.read(i)) for i in pack.infolist() if not i.is_dir()]
    pack = tarfile.open(fileobj=io.BytesIO(data))
    return [(m.name, lambda m=m: pack.extractfile(m).read()) for m in pack if m.isfile()]


def unpack(job):
    """Fetches one archive of bodies or clothes and keeps the files that are used."""
    url, checksum, used = job
    done = FOLDER / "human" / f".{checksum[:12]}"
    if done.exists():
        return
    data = get(url)
    if data[:2] == b"\x1f\x8b":
        data = zlib.decompress(data, 31)
    if hashlib.sha256(data).hexdigest() != checksum:
        raise ValueError(f"{url} arrived damaged or changed")
    for name, read in contents(data):
        found = re.fullmatch(used, name)
        if not found:
            continue
        path = found[1]
        if not re.fullmatch(r"[\w-][\w ./()+-]*", path) or ".." in path:
            raise ValueError(f"unexpected path {path}")
        place = FOLDER / "human" / path
        place.parent.mkdir(parents=True, exist_ok=True)
        place.write_bytes(read())
    done.touch()


if __name__ == "__main__":
    jobs = [job for name in SURFACES + PLANTS + THINGS for job in wanted(name, name not in SURFACES)]
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(save, jobs))
        list(pool.map(unpack, HUMAN))
    print(f"{len(jobs)} files of the street and {len(HUMAN)} packs of people in {FOLDER}")
