"""Makes the surfaces and models of the street into public/street.

    blender --background --factory-startup --python tools/blender/street.py -- [--draft] [--out FOLDER] [name ...]

It needs the photographs that photos.py fetches and the lettering that labels.mjs draws.
"""
import argparse
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True

import decor  # noqa: E402
import fittings  # noqa: E402
import kit  # noqa: E402
import machines  # noqa: E402
import people  # noqa: E402
import poles  # noqa: E402
import rooms  # noqa: E402
import sale  # noqa: E402
import sites  # noqa: E402
import stalls  # noqa: E402
import station  # noqa: E402
import surfaces  # noqa: E402
import trains  # noqa: E402
import trees  # noqa: E402
import vehicles  # noqa: E402
import walls  # noqa: E402
import wares  # noqa: E402

PARTS = {
    "ground": lambda out, draft: surfaces.make(out),
    "walls": lambda out, draft: walls.make(out, *((2048, 16) if draft else ())),
    "plants": lambda out, draft: trees.make(out, *((256, 12) if draft else ())),
    "vehicles": lambda out, draft: vehicles.make(out, *((512, 4) if draft else ())),
    "sale": lambda out, draft: sale.make(out, *((512, 4) if draft else ())),
    "stalls": lambda out, draft: stalls.make(out, *((1024, 4) if draft else ())),
    "sites": lambda out, draft: sites.make(out, *((1024, 4) if draft else ())),
    "poles": lambda out, draft: poles.make(out, *((512, 4) if draft else ())),
    "rooms": lambda out, draft: rooms.make(out, 512 if draft else 1024),
    "wares": lambda out, draft: wares.make(out, *((1024, 4) if draft else ())),
    "fittings": lambda out, draft: fittings.make(out, *((1024, 4) if draft else ())),
    "machines": lambda out, draft: machines.make(out, *((1024, 4) if draft else ())),
    "decor": lambda out, draft: decor.make(out, *((1024, 4) if draft else ())),
    "trains": lambda out, draft: trains.make(out, *((2048, 4) if draft else ())),
    "station": lambda out, draft: station.make(out, *((2048, 4) if draft else ())),
    "people": lambda out, draft: people.make(out, 0.25 if draft else 1),
}


def main():
    parser = argparse.ArgumentParser(prog="street.py")
    parser.add_argument("names", nargs="*")
    parser.add_argument("--draft", action="store_true", help="small and grainy, for a quick look")
    parser.add_argument("--out", type=Path, default=HERE.parents[1] / "public" / "street")
    parser.add_argument("--processor", action="store_true", help="do not use the graphics card")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    unknown = [n for n in args.names if n not in PARTS]
    if unknown:
        parser.error(f"no part called {', '.join(unknown)}")
    kit.PROCESSOR = args.processor
    args.out.mkdir(parents=True, exist_ok=True)
    for name in args.names or PARTS:
        PARTS[name](args.out.resolve(), args.draft)


main()
