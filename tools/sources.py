"""Download public inputs only at build time; pin their bytes for later rebuilds."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import file_digest
import json
from pathlib import Path
import subprocess

CACHE = Path(".geodata")
LOCK = Path("tools/sources.json")
BUCKET = "https://copernicus-dem-90m.s3.amazonaws.com/"
URLS = {
    "boundary.json": "https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/ROU/ADM0/geoBoundaries-ROU-ADM0.geojson",
    "romania.osm.pbf": "https://download.geofabrik.de/europe/romania/romania-261216.osm.pbf",
}


def tile_urls():
    available = set((CACHE / "tileList.txt").read_text().splitlines())
    for lat in range(42, 50):
        for lon in range(18, 32):
            tile = f"Copernicus_DSM_COG_30_N{lat}_00_E0{lon}_00_DEM"
            if tile in available:
                yield f"{lat}-{lon}.tif", f"{BUCKET}{tile}/{tile}.tif"
                yield f"{lat}-{lon}-water.tif", f"{BUCKET}{tile}/AUXFILES/{tile[:-3]}WBM.tif"


def fetch(item):
    name, url = item
    path = CACHE / name
    if not path.exists() or not path.stat().st_size:
        temp = path.with_suffix(path.suffix + ".part")
        subprocess.run(["curl", "-fsSL", "--retry", "3", "--max-time", "1200",
                        url, "-o", str(temp)], check=True)
        temp.replace(path)
    with path.open("rb") as data:
        digest = file_digest(data, "sha256").hexdigest()
    return name, digest


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True)
    fetch(("tileList.txt", BUCKET + "tileList.txt"))
    with ThreadPoolExecutor(6) as pool:
        hashes = dict(pool.map(fetch, [*tile_urls(), *URLS.items()]))
    if LOCK.exists():
        expected = json.loads(LOCK.read_text())
        changed = set(expected.items()) ^ set(hashes.items())
        if changed:
            raise ValueError(f"Input changed; review before rebuilding: {changed}")
    else:
        LOCK.write_text(json.dumps(hashes, indent=2, sort_keys=True) + "\n")
    print(f"{len(hashes)} source files verified")
