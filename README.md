# Tiny Romania

Drive across a miniature Romania or open a north-up map and jump to another
part of the country. This first iteration combines the terrain and test car
with free-point map travel. Forests are painted ground cover, not individual
trees. No cities, roads, animals, encounters or other explorers are included.

## Run

Use Node.js 22.13+ or 24+ and a WebGL 2 browser. The playable terrain is in
`public`; normal startup does not require GIS tools, API keys or map services.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the printed local URL. `npm.cmd run build` produces `dist` with relative
URLs for static hosting. Serve over HTTP, not `file:`. `npm.cmd run preview`
serves the built files.

| Action | Touch / mouse | Keyboard |
| --- | --- | --- |
| Forward, brake, reverse | Left pad up or down | W/S or Up/Down |
| Steer | Right pad left or right | A/D or Left/Right |
| Open map / return stopped | Folded map / close | M / Escape |
| Inspect map | Pinch, wheel or +/−; drag when zoomed | +/− and arrows |
| Fit Romania | Four corners | Home |
| Jump, retaining heading | Tap or click land or water | Arrows move the map under the crosshair; Enter selects |
| Inspect coordinates, surface and speed | Development build only | I |

The car starts on dry ground west of Brașov, pointing southwest. Coast,
reverse, cross rivers and drive beyond the border. The map accepts jumps
up to four car lengths outside the country. Driving farther out gradually
resists outward motion; turning and returning remain possible.

## Scale and review

The projected footprint measures **60 × 42.102 car lengths** (CL). One CL
represents 12.246 km horizontally. The national high point of the smoothed
display mesh is 2 CL above the sea; these are **not** survey heights. The
camera sits 5.4 CL behind and 2.95 CL above the car on level ground, looking
down about 21° with a 49° vertical field of view. It lifts for intervening
ridges and gives more room behind in reverse without flipping.

For a quick comparison, drive into the ridge ahead, open the map and try
the western border, the channels east of the Delta label, then the Black Sea.
At cruise the car travels 20 CL forward or 10 CL backward in ten seconds.
Full-lock radius is 1.5 CL. This is a scale and driving review, not a
geographic certification or a release build.

## Rebuild the terrain (optional)

Use Python 3.12 and curl on PATH. From the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r tools\requirements.txt
.\.venv\Scripts\python.exe tools\sources.py
.\.venv\Scripts\python.exe tools\terrain.py
```

`tools\sources.py` caches about 815 MiB in `.geodata`, outside the build,
and checks every source against `tools\sources.json`. Dated extracts can
expire. Retain the cache to reproduce this edition; do not silently substitute
a newer extract. `tools\terrain.py build` reruns just the final packing stage
once the relief and cover have been generated.

The builder projects WGS84 longitude/latitude into a Lambert azimuthal
equal-area plane centered on 46° N, 25° E. The unbuffered boundary sets both
axes. East is +X, north is −Z. The 1,777 × 1,345 grid starts at the northwest
sample, 24 intervals per CL (510 m per interval). `world.json` records the
projection, bounds, scale, grid and spawn. `terrain.png` packs display height
in the first 12 bits, surface class in the next four and signed border distance
in blue. `water.png` softens channel edges. `cover.png` is the separate OSM
derivative. Preserve [credits and licensing](public/credits.txt) with the build.

**Limitations:** the DEM is a surface model; smoothing can shift local peaks.
Rivers are widened for visibility, tiny lakes enlarged and water heights
approximated from local relief. Minor streams, outlets, islands and border
alignment still need independent review. Water shares the travel mesh rather
than simulating a separate bed. The terrain immediately beneath the car blends
toward its wheel contact plane. Forest coverage depends on mapped polygons.
Desktop browser emulation does not establish physical phone performance.

## Checks

`npm.cmd test` runs the movement, car bounds and projection-of-map-input
checks. For browser journeys use `npx.cmd playwright install chromium` then
`npm.cmd run test:browser`, or set `$env:PLAYWRIGHT_CHANNEL='msedge'` to use
an installed Edge. These cover two simultaneous touches, rotation, reverse,
map interruption, pinch, drag, keyboard navigation and relocation to water.