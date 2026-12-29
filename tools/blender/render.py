"""Renders the pictures of the interface into public/ui.

    blender --background --factory-startup --python tools/blender/render.py -- [--draft] [--out FOLDER] [--blend FOLDER] [name ...]

No name means all. --blend saves the scenes as .blend files instead, to open and change them in Blender. The lettering in textures/ comes from labels.mjs.
"""
import argparse
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True

import bpy  # noqa: E402

import frames  # noqa: E402
import kit  # noqa: E402
import things  # noqa: E402
import town  # noqa: E402

PICTURES = {
    "rupee": things.coins, "chai": things.chai, "bag": things.bag, "map": things.town_map, "cam": things.film_camera, "sound": things.horn, "clock": things.clock,
    "home": town.home, "toto": town.toto_icon, "train": town.train, "crest": town.crest,
    "bezel": frames.bezel, "hud-plaque": frames.plaque, "sign-enamel": frames.sign, "placard": frames.placard,
}


def main():
    parser = argparse.ArgumentParser(prog="render.py")
    parser.add_argument("names", nargs="*")
    parser.add_argument("--draft", action="store_true", help="fewer samples, for a quick look")
    parser.add_argument("--out", type=Path, default=HERE.parents[1] / "public" / "ui")
    parser.add_argument("--blend", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    unknown = [n for n in args.names if n not in PICTURES]
    if unknown:
        parser.error(f"no picture called {', '.join(unknown)}")
    for name in args.names or PICTURES:
        kit.reset()
        PICTURES[name]()
        if args.blend:
            args.blend.mkdir(parents=True, exist_ok=True)
            bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve() / f"{name}.blend"), copy=True)
            continue
        kit.render(args.out.resolve() / f"{name}.png", 24 if args.draft else 220)


main()
