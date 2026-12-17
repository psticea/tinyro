"""Build north-first, point-sampled grids in the common Romania metric plane."""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import sys
import unicodedata

import numpy as np
import osmium
from PIL import Image
import pyproj
import rasterio
from rasterio.features import rasterize
import scipy.ndimage as nd
import shapely
from shapely.geometry import shape

from sources import CACHE

OUT = Path("public")
OUT.mkdir(exist_ok=True)
PROJ = "+proj=laea +lat_0=46 +lon_0=25 +datum=WGS84 +units=m +no_defs"
project = pyproj.Transformer.from_crs(4326, PROJ, always_xy=True)


def metric(geom):
    return shapely.transform(geom, project.transform, interleaved=False)


boundary = metric(shape(json.loads((CACHE / "boundary.json").read_bytes())["features"][0]["geometry"]))
west, south, east, north = boundary.bounds
assert boundary.is_valid and west < 0 < east and south < 0 < north
unit = (east - west) / 60
e0, n0 = (west + east) / 2, (north + south) / 2
density = 24
cell = unit / density
rows, cols = 56 * density + 1, 74 * density + 1
grid = rasterio.transform.from_origin(e0 - cols * cell / 2, n0 + rows * cell / 2, cell, cell)


def point(lon, lat):
    e, n = project.transform(lon, lat)
    return (e - e0) / unit, (n0 - n) / unit


def mask(features, **kwargs):
    return rasterize(features, out_shape=(rows, cols), transform=grid, dtype="uint8", **kwargs)


def relief():
    # Inverse sample the native one-degree COGs. Missing Black Sea tiles are
    # entirely ocean. Every other missing sample is an error, not flat land.
    e, n = np.meshgrid(e0 + (np.arange(cols) - cols // 2) * cell,
                       n0 - (np.arange(rows) - rows // 2) * cell)
    lon, lat = project.transform(e, n, direction="INVERSE")
    elevation = np.zeros_like(e, dtype="float32")
    water = np.ones_like(e, dtype="uint8")
    keys = (np.floor(lat) * 100 + np.floor(lon)).astype(int)
    for key in np.unique(keys):
        y, x = divmod(key, 100)
        path = CACHE / f"{y}-{x}.tif"
        if not path.exists() and x >= 29 and y <= 45 and not (
                f"N{y}_00_E0{x}_00_DEM" in (CACHE / "tileList.txt").read_text()):
            continue
        at = keys == key
        with rasterio.open(path) as src, rasterio.open(CACHE / f"{y}-{x}-water.tif") as wbm:
            assert src.crs.to_epsg() == 4326 and src.transform == wbm.transform
            px, py = ~src.transform * (lon[at], lat[at])
            rc = py - .5, px - .5
            elevation[at] = nd.map_coordinates(nd.gaussian_filter(src.read(1), 2), rc, order=1, mode="nearest")
            water[at] = nd.map_coordinates(wbm.read(1), rc, order=0, mode="nearest")
    inside = mask([boundary]) > 0
    signed = (nd.distance_transform_edt(inside) - nd.distance_transform_edt(~inside))
    signed = (signed - np.sign(signed) * .5) / density
    assert elevation[inside].max() > 2300 and elevation.min() > -100
    np.savez(CACHE / "relief.npz", elevation=elevation, water=water, signed=signed)


def plain(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if not unicodedata.combining(c))


def cover():
    # Separate ODbL layer: woodland coverage, wetlands, closed waters and river widths.
    tags = [("natural", "wood"), ("landuse", "forest"), ("natural", "wetland"),
            ("natural", "water"), ("waterway", "riverbank")]
    data = (osmium.FileProcessor(str(CACHE / "romania.osm.pbf"))
            .with_locations("sparse_mem_array").with_areas(osmium.filter.TagFilter(*tags))
            .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY | osmium.osm.AREA))
            .with_filter(osmium.filter.TagFilter(*tags, ("waterway", "river"), ("waterway", "canal"))))
    factory = osmium.geom.WKBFactory()
    layers = defaultdict(list)
    named = set()
    main = {"mures", "olt", "somes", "crisul repede", "crisul negru", "crisul alb",
            "timis", "bega", "jiu", "arges", "dambovita", "ialomita", "siret", "bistrita",
            "prut", "buzau", "tarnava mare", "tarnava mica", "tarnava"}
    for item in data:
        t = item.tags
        name = plain(t.get("name:ro", t.get("name", "")))
        if item.is_area():
            geo = metric(shapely.from_wkb(factory.create_multipolygon(item)))
            if geo.area < 35000 and not any(s in name for s in ("balea", "bucura", "sfanta ana", "rosu")):
                continue
            if t.get("natural") == "wood" or t.get("landuse") == "forest":
                kind = 1
            elif t.get("natural") == "wetland":
                kind = 2
            elif t.get("water") == "river" or t.get("waterway") == "riverbank":
                kind = 4
            else:
                kind = 3
                if any(s in name for s in ("balea", "bucura", "sfanta ana", "lacul rosu")):
                    geo = geo.buffer(850)
        elif t.get("waterway") in ("river", "canal") and len(item.nodes) > 1:
            if any(s in name for s in ("dunarea", "danube", "донaу", "дунав", "дунай")) and "canal" not in name:
                kind = 6
            elif any(s in name for s in ("chilia", "sulina", "sfantu gheorghe", "sf. gheorghe")):
                kind = 5
            elif name.removeprefix("raul ") in main:
                kind = 5
                named.add(name.removeprefix("raul "))
            elif t.get("waterway") == "river" and name:
                kind = 4
            else:
                continue
            geo = metric(shapely.from_wkb(factory.create_linestring(item)))
        else:
            continue
        layers[kind].append(geo.simplify(90))
    print("OSM layers", {k: len(v) for k, v in layers.items()}, "names not matched", main - named)
    result = np.zeros((rows, cols), dtype="uint8")
    for kind in sorted(layers):
        active = mask(layers[kind], all_touched=kind >= 3) > 0
        if kind in (5, 6):
            active = nd.binary_dilation(active, iterations=kind - 4)
        result[active] = kind
    Image.fromarray(result).save(OUT / "cover.png", optimize=True)


def build():
    terrain = np.load(CACHE / "relief.npz")
    raw, water, signed = terrain["elevation"], terrain["water"], terrain["signed"]
    osm = np.array(Image.open(OUT / "cover.png"))
    # Filter the display surface at wheel scale, preserving the source for inspection.
    h = nd.gaussian_filter(np.maximum(raw, 0), 2.25)
    peak = h[signed >= 0].max()
    h *= 2 / peak
    sea = water == 1
    h[sea] = 0
    lakes = ((water == 2) | (osm == 3)) & ~sea & (osm < 4)
    ids, count = nd.label(lakes)
    levels = nd.median(h, ids, np.arange(1, count + 1))
    h[lakes] = levels[ids[lakes] - 1]
    rivers = ((water == 3) | (osm >= 4)) & ~sea
    low = nd.minimum_filter(h, 5)
    h[rivers] = .55 * h[rivers] + .45 * low[rivers]
    h = nd.gaussian_filter(h, .7)
    h[sea] = 0
    h *= 2 / h[signed >= 0].max()
    kinds = np.select([sea, rivers, lakes, osm == 2, osm == 1], [1, 2, 3, 4, 5], 0)
    # Feather the raster stair steps, keeping tributaries finer than trunk rivers.
    strength = np.where(rivers & (osm == 4) & (water == 0), .63, 1.)
    coverage = nd.gaussian_filter(strength * (sea | rivers | lakes), .88)
    Image.fromarray(np.rint(coverage * 255).astype("uint8")).save(OUT / "water.png", optimize=True)
    heights = np.rint(h * 1600).astype("uint16")
    assert heights.max() < 4096
    packed = np.stack([heights >> 4, (heights & 15) * 16 + kinds,
                       np.clip(np.rint(128 + signed * 20), 0, 255)], axis=2)
    Image.fromarray(packed.astype("uint8")).save(OUT / "terrain.png", optimize=True)

    x, z = point(25.55, 45.73)
    r, c = round(z * density) + rows // 2, round(x * density) + cols // 2
    slope = np.hypot(*np.gradient(h)) * density
    dry = nd.distance_transform_edt((kinds == 0) | (kinds == 5)) / density
    rr, cc = np.indices(h.shape)
    offset = np.hypot(rr - r, cc - c) / density
    good = (offset < 1.5) & (dry > .55) & (slope < .08) & (raw > 450) & (raw < 680)
    if not good.any():
        raise ValueError("No dry, gentle start in the basin")
    r, c = np.unravel_index(np.argmin(np.where(good, offset + slope * 3, np.inf)), h.shape)
    start = dict(x=(c - cols // 2) / density, z=(r - rows // 2) / density, heading=-2.12)
    meta = dict(projection=PROJ, bounds=boundary.bounds, metresPerCar=unit, density=density,
                depth=(north - south) / unit, cols=cols, rows=rows, start=start,
                sha256=sha256((OUT / "terrain.png").read_bytes()).hexdigest())
    (OUT / "world.json").write_text(json.dumps(meta, indent=2) + "\n")
    print(meta, "start elevation, slope, dry radius", raw[r, c], slope[r, c], dry[r, c])
    print("Surface counts", np.bincount(kinds.ravel()))


if __name__ == "__main__":
    for stage in sys.argv[1:] or ["relief", "cover", "build"]:
        {"relief": relief, "cover": cover, "build": build}[stage]()
