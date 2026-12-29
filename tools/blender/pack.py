"""Writes models for the game: one file of numbers, and a list that says where each model lies in it."""
import json

import numpy as np

KINDS = {"position": ("<f4", 3), "normal": ("i1", 4), "uv": ("<f4", 2), "color": ("u1", 4), "cloth": ("<f4", 2), "facts": ("u1", 4), "bone": ("u1", 4), "pull": ("u1", 4)}


def write(folder, name, models):
    """models: name -> {position, normal, uv, color, index}. The game's y is up and things look to -z."""
    listing, parts, at = {}, [], 0
    for key, m in models.items():
        entry = {}
        for part, (kind, size) in {**KINDS, "index": ("<u4", 1)}.items():
            if part not in m:
                continue
            a = np.asarray(m[part], dtype=np.float32 if part != "index" else np.uint32)
            if part == "normal":
                a = np.concatenate([np.clip(a, -1, 1) * 127, np.zeros((len(a), 1), np.float32)], 1).round()
            if part in ("color", "pull"):
                a = (np.clip(a, 0, 1) * 255).round()
                if a.shape[1] == 3:
                    a = np.concatenate([a, np.full((len(a), 1), 255, np.float32)], 1)
            data = a.astype(kind).tobytes()
            data += b"\0" * (-len(data) % 4)
            entry[part] = [at, a.size]
            parts.append(data)
            at += len(data)
        listing[key] = entry
    (folder / f"{name}.bin").write_bytes(b"".join(parts))
    (folder / f"{name}.json").write_text(json.dumps(listing, separators=(",", ":")) + "\n")
