"""Evens out the photographed grounds, so that the game can tint them and lay them side by side without seams."""
import bpy
import numpy as np

import kit

PHOTOS = kit.TEXTURES.parent / "photos"


def read(name, kind="Diffuse"):
    image = bpy.data.images.load(str(next((PHOTOS / name).glob(f"{kind}.*"))))
    image.colorspace_settings.name = "Non-Color"
    w, h = image.size
    px = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(px)
    bpy.data.images.remove(image)
    return px.reshape(h, w, 4)[..., :3]


def write(px, path, quality=86):
    h, w = px.shape[:2]
    image = bpy.data.images.new(path.stem, w, h)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(np.concatenate([np.clip(px, 0, 1), np.ones((h, w, 1))], -1).astype(np.float32).ravel())
    image.filepath_raw, image.file_format = str(path), "JPEG"
    image.save(quality=quality)
    bpy.data.images.remove(image)


def blur(px, reach):
    """A wide blur that wraps around the rim."""
    fx, fy = np.fft.fftfreq(px.shape[1]), np.fft.fftfreq(px.shape[0])
    soft = np.exp(-2 * (np.pi * reach) ** 2 * (fx[None, :] ** 2 + fy[:, None] ** 2))
    return np.stack([np.fft.ifft2(np.fft.fft2(px[..., c]) * soft).real for c in range(px.shape[2])], -1)


def even(px, mean, spread, reach=90, keep=0.35):
    """Takes out most of the large light and dark patches, which would show as a pattern, and sets the average colour."""
    low = blur(px, reach)
    px = px - low * (1 - keep)
    px = (px - px.mean((0, 1))) / px.std()
    return np.clip(px * spread + np.asarray(mean), 0, 1)


def grey(px):
    return px @ np.array([0.3, 0.59, 0.11], dtype=np.float32)[:, None]


def clouds(size, seed, power):
    """Soft noise that repeats without a seam."""
    r = np.random.default_rng(seed)
    f = np.hypot(np.fft.fftfreq(size)[None, :], np.fft.fftfreq(size)[:, None]) * size
    f[0, 0] = 1
    wave = r.normal(size=(size, size)) + 1j * r.normal(size=(size, size))
    n = np.fft.ifft2(wave * f ** -power * (f > 1.5)).real
    return np.clip(0.5 + (n / n.std()) * 0.17, 0, 1)[..., None]


def make(out):
    write(even(read("dirt_floor") * 0.6 + read("sandy_gravel") * 0.4, (0.60, 0.545, 0.47), 0.085), out / "dirt.jpg")
    write(read("dirt_floor", "nor_gl"), out / "dirt-slopes.jpg", 84)
    write(even(read("asphalt_02"), (0.42, 0.415, 0.405), 0.095, keep=0.6), out / "asphalt.jpg")
    write(read("asphalt_02", "nor_gl"), out / "asphalt-slopes.jpg", 84)
    write(even(read("tree_bark_03") @ np.array([[0.6, 0.35, 0.3], [0.35, 0.6, 0.35], [0.05, 0.05, 0.35]], dtype=np.float32), (0.43, 0.375, 0.32), 0.12), out / "bark.jpg")
    write(read("tree_bark_03", "nor_gl"), out / "bark-slopes.jpg", 84)
    # Three grey pictures in one: plaster, concrete and soft clouds.
    plaster = even(grey(read("white_plaster_02")) + 0.6 * grey(read("painted_plaster_wall")), 0.5, 0.11, 60, 0.3)
    concrete = even(grey(read("dirty_concrete")), 0.5, 0.15, 90, 0.7)
    write(np.concatenate([plaster, concrete, clouds(1024, 5, 1.55)], -1), out / "grain.jpg", 90)
    # Broken stone of the track, slabs of the platforms, bare concrete.
    write(even(read("gravel_stones") + 0.12, (0.47, 0.435, 0.4), 0.15, keep=0.5), out / "ballast.jpg")
    write(read("gravel_stones", "nor_gl"), out / "ballast-slopes.jpg", 84)
    write(even(read("concrete_pavement_02"), (0.56, 0.555, 0.54), 0.075, keep=0.6), out / "paving.jpg")
    write(read("concrete_pavement_02", "nor_gl"), out / "paving-slopes.jpg", 84)
    write(even(read("brushed_concrete"), (0.6, 0.585, 0.56), 0.07, keep=0.6), out / "concrete.jpg")
    write(read("brushed_concrete", "nor_gl"), out / "concrete-slopes.jpg", 84)
    # Zigzag blocks and thin grass on earth, in front of the station.
    write(even(read("concrete_pavers"), (0.6, 0.53, 0.4), 0.1, keep=0.6), out / "blocks.jpg")
    write(read("concrete_pavers", "nor_gl"), out / "blocks-slopes.jpg", 84)
    write(even(read("grass_ground"), (0.46, 0.39, 0.26), 0.1, keep=0.6), out / "turf.jpg")
    write(read("grass_ground", "nor_gl"), out / "turf-slopes.jpg", 84)
