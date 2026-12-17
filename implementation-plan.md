# Tiny Romania — implementation plan

## Prompt to start the new repository

> Read `requirements.md` and this plan before writing code. Build **milestone 1 only** in this repository. The result must be a driveable, geographically recognizable Romania, 60 toy car lengths wide. Use real relief, a real border, rivers, lakes, the Danube Delta and the Black Sea. Use simple colors and one unbranded placeholder car, with working independent throttle/reverse and steering sticks. Nothing else belongs on the terrain. Add a developer inspection view for checking geography, not a player-facing map. Do not build the bear, art assets, roads, cities, vegetation, landmarks, encounters, menus, weather or audio yet. Verify the country from above and from the driver's view. Deliver the runnable build, source and licensing notes, measurements, representative captures and known limitations. **Stop for approval.** Do not move to the next milestone just because the code runs.

Copy both documents together into the new repository. [Requirements](requirements.md) is the product brief; this file sets execution order and acceptance checks. No Tiny Earth checkout or service is required. If the repository is empty, scaffold a small TypeScript + Vite + Three.js app. If it already has a compatible toolchain, use it. Keep the terrain builder separate from browser code.

## Delivery order

| Milestone | Deliverable | Requires |
| --- | --- | --- |
| **1** | **Geographic terrain and a driveable plain car. First handoff.** | Nothing from another game |
| 2 | Full-screen country map and safe travel | Approved scale, camera and surface |
| 3 | Walking bear, final toy car and explorer switching | Stable movement and map state |
| 4 | One finished route proving the encounter design | Map, both explorers, approved geography |
| 5 | Full country: cities, sights, wildlife and regional vegetation | Approved route, content budgets and placement checks |
| 6 | Local atmosphere, audio, facts, settings and accessibility | Stable content, map and interaction rules |
| 7 | Performance, installation and release | All previous gates |

The numbered milestones are **separate approvals**, not instructions to generate a whole game in one pass. Within milestone 1, geography work and the placeholder controls can proceed independently until they meet on the same terrain. Do not mistake a test plane, map screenshot or loading demo for the first delivery.

## Milestone 1 — prove the world and the drive

### 1A. Establish the geographic evidence

Start with a small reference inventory. Each imported dataset needs a publisher, exact edition, acquisition URL and date, coverage, coordinate system, vertical datum where relevant, source resolution, checksum, license and required credit. Record transformations and manual corrections. Keep licensed raw data outside the deployable folder. Do not assume a public download is redistributable.

| Layer | Starting point | How to use it |
| --- | --- | --- |
| National boundary | [geoBoundaries gbOpen Romania ADM0 metadata](https://www.geoboundaries.org/api/current/gbOpen/ROU/ADM0/), [Romanian open data portal](https://data.gov.ro/) | Compare the outline, coverage year and detail. Prefer a suitable documented national dataset when available. Use the detailed polygon, not a cartographic thumbnail. Check the Delta, river islands and the maritime edge. |
| Elevation | [Copernicus DEM GLO-30 / GLO-90](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) | Mosaic Romania **and a buffer**. This is a surface model, not a bare-earth survey. Remove canopy/building spikes at game scale. Prefer GLO-30 where useful; downsample offline. Check access and attribution before shipping derivatives. |
| Hydrography | [Copernicus EU-Hydro](https://land.copernicus.eu/en/products/eu-hydro), [OpenStreetMap licensing](https://www.openstreetmap.org/copyright) | Use river lines, water polygons and flow topology together. Distinguish the observed river network from modeled drainage. If supplementing with OSM, obtain a lawful extract, track provenance and handle ODbL obligations. Do not scrape map tiles. |
| Cross-checks | [UNESCO Danube Delta](https://whc.unesco.org/en/list/588/), [Romanian national mapping portal](https://geoportal.ancpi.ro/), documented topographic and water authority references | Check independently of the geometry used for rendering. Reference access alone does not grant permission to redistribute imagery. |

These are **candidate sources**, not preapproved inputs. Pin an actual release, not a moving `current` URL. Keep attribution with the build. If access, license or quality is unresolved, report the specific missing input. Never substitute invented terrain, trace a commercial map or label fictitious data as surveyed.

Before generating assets, mark reference points spanning the west, north, south and east, the Moldoveanu summit, Brașov depression, Olt gorge, Mureș exit, Iron Gates, Danube bend, Prut confluence, Tulcea and Delta mouths. Check these against a second source. Keep their measured coordinates separate from the generated output so the comparison can catch a shifted map.

### 1B. Fix the coordinate contract before drawing

1. Read longitude and latitude in WGS84 decimal degrees. Validate the order with a known Romanian point before processing the country. Suggested offline tools: GDAL/PROJ or Python with `pyproj`, `rasterio` and `shapely`. Keep the browser free of the raw GIS pipeline.
2. Reproject **every** layer to the same metric plane. A reproducible starting definition is `+proj=laea +lat_0=46 +lon_0=25 +datum=WGS84 +units=m +no_defs`. Force longitude/easting first in conversion APIs. Use the same stored projection definition on import and export.
3. Repair invalid boundary geometry while retaining valid islands and holes. Separate the country's land/coast footprint from territorial sea. Take the national bounds **before** buffering, raster padding or display simplification. Save them in generated metadata.
4. Use the following transform. `E` and `N` are projected metres; `x` and `z` are game units. Invert it for inspection, map selection and placement reports.

```text
scale = 60 / (eastMax - eastMin)
E0 = (eastMax + eastMin) / 2
N0 = (northMax + northMin) / 2
x = (E - E0) * scale
z = (N0 - N) * scale
E = E0 + x / scale
N = N0 - z / scale
countryDepth = (northMax - northMin) * scale
metresPerCar = 1 / scale
```

5. Store absolute source elevations and apply vertical exaggeration separately. Start with a linear display scale of `1.8 / 2544` CL per metre above sea level. Keep real heights for labels. Adjust only the presentation curve if needed; do not flatten the entire south, insert arbitrary peaks or amplify individual tiles independently.
6. Prove west/east at `x = -30` and `x = +30`, north at negative `z`, one horizontal scale on both axes, and a **1.000 CL** car. Report the computed country depth and metres per car. Do not hard-code a guessed north–south height or assume a 60-by-60 country.

**Gate:** plot the boundary and 12 or more independent controls in a flat inspection render. No flipped axes, transposed map, shifted coast or aspect distortion. Round-trip projection error below 1 metre for the controls is a numerical check, **not** evidence that the source itself is accurate.

### 1C. Build the surface offline

Produce a deterministic small runtime dataset, not a pile of source rasters. Suggested outputs: a manifest containing projection, extent, grid convention, scale and checksums; quantized heights; national and water masks; retained water paths and boundary geometry. Use a reproducible rebuild command and a compact checked-in playable dataset when licensing allows.

1. **Extent and detail.** Start near 2,048 samples across the 60 CL national width, with proportional depth and additional margin. At this resolution a car spans about 34 cells. Compute actual ground resolution from the projection. Use 16-bit heights or equivalent. Preserve shared samples on tile edges and explicitly define pixel centers, row direction and no-data values. Test coarser and finer grids before increasing cost.
2. **Relief.** Mosaic at a common elevation datum, fill only genuine no-data holes, and resample with a ridge- and valley-aware filter. Check slope and normals at tile joins. Downsampling may lower a summit; preserve verified high points through local resampling, not a spike or a second mountain prop. Keep true elevations distinct from visual smoothing for the wheels.
3. **Water.** Reconcile coast, lake polygons and river lines before rasterization. Keep source centerlines and topology. Join tributaries to the correct downstream reach, preserve dams and islands, and handle border crossings before clipping. Condition river profiles downstream, flatten individual lake surfaces at their own levels, carve banks and beds gently, and join the three Delta branches to the sea. Use a separate water elevation where the bed is below the surface.
4. **Readable small features.** Start with main river display widths near 0.08–0.18 CL; use wider major Danube reaches based on the source. Use subpixel coverage or linework for minor channels. For a tiny lake, first improve sampling, then allow a modest documented symbol around the true center. Never widen into a neighboring valley, erase a barrier, turn a tributary into a lake or connect separate basins. Zoomed map outlines can show the true shapes.
5. **Boundary and exterior.** Derive signed distance to the national polygon, positive inside and negative outside. Use it for land tint and outer travel limits, not to decide if a sample is water. Keep a minimum 4 CL playable exterior, then a soft outer stop and enough extra render-only terrain to fill the view. Continue terrain and water across borders. A shared river stays blue even where the outside field becomes ivory.
6. **Minimal presentation.** A handful of softly blended colors: meadow green, lighter plains, muted uplands, pale rock, shallow aqua, deep blue, cream exterior. One directional light, ambient fill and a subtle border. No aerial imagery, decorative texture packs, visible tile boundaries, noise layers hiding bad data or costly polish. Shade slopes enough to read relief from the driver's view.

**Gate:** compare plan view, shaded relief and drainage against independent references. Inspect the Danube turning north, the Olt passing through the mountains, the separate Apuseni, the interior plateau and the Delta. Photograph or capture faults before tuning the camera. Fix geographic mistakes in the generated data or source transform, never by painting over them.

### 1D. One runtime surface, one car

Keep the runtime small. A suitable separation of responsibilities is:

| Component | Responsibility |
| --- | --- |
| Geography | Load and validate metadata. Convert source coordinates, grid coordinates and world positions. No browser map service. |
| Surface | Sample terrain and water, build shared-edge mesh tiles, derive normals, answer ray hits and border distance. |
| Drive | Pure, time-based vehicle state, signed speed, steering, acceleration, braking, stopping and outer bounds. No DOM or rendering. |
| Input | Convert touch and keyboard to normalized throttle and steer values. Own pointer IDs, cancellation, focus and safe areas. |
| Scene | Draw terrain, test car, shadow and two thumb controls. Set the follow camera and optional developer inspection camera. |

Use a shared query such as `sample(x, z) → { groundY, waterY, waterKind, surfaceY, normal, borderDistance, inside }`. `waterY` is absent on dry terrain. `surfaceY` is the actual travel surface. Match mesh triangle interpolation or test the difference explicitly. A camera ray, the wheel contact and a future map jump must not disagree about the same shore.

**Placeholder:** a single bright, rounded block with four readable wheels, a contrasting hood/front and a small ground shadow. Length 1 CL, starting width about 0.55 CL, wheelbase about 0.65 CL. No final art or driver. Measure actual transformed bounds, not just a configuration value.

**Control loop:**

1. Assign the left and right sticks their own captured pointer IDs. Use only the vertical displacement on the left and horizontal displacement on the right. Ignore cross-axis wobble. Remap the first 10–15% of travel to zero, with progressive control beyond it. Use the same normalized values for keyboard input.
2. Simulate with bounded time steps, for example at 60 Hz with a capped accumulator. Discard elapsed background time. Ease signed velocity toward the target. Opposite input brakes to zero before reversing. Neutral throttle brakes gently; neutral steering centers the wheels. No instantaneous yaw while parked.
3. A simple kinematic bicycle model is sufficient. Let zero heading point north and positive heading turn east. With `v` signed, `L` the wheelbase and `δ` the front steering angle, use `yawRate = v * tan(δ) / L`. Choose maximum steering from the desired turning radius. Integrate `x` along `sin(heading)` and `z` along `-cos(heading)` using the midpoint heading. This automatically reverses steering while backing up.
4. Sample the wheels or equivalent support points for height, pitch and roll. Smooth chassis orientation, not the player's horizontal intent. Keep wheels planted; never let dramatic vertical exaggeration strand or flip the car. Roll the wheels in proportion to distance and reverse them when backing up.
5. On water, blend to the local water plane without changing heading or losing steering. In this milestone, no animated floats are necessary. Crossing a border is an ordinary movement step. At the outer edge reduce only the outward component of velocity, retain sideways travel and allow an immediate inward command.
6. The camera follows behind and above the car, looking ahead. Keep the horizon upright. Follow turns smoothly; don't point backward simply because speed is negative. At rest, stop camera drift. React to screen resizing without changing position or heading. Check slopes for terrain between the camera and the car.

**Inspection only:** a development flag or key may switch to a fitted orthographic national view with a scale bar, coordinates, control points and optional raw boundary/water overlays. Provide a development-only way to start at known coordinates for rapid checks. No player-facing selectable map, city pins or destinations yet.

### 1E. First acceptance review — stop here

Keep checks small and reproducible. Record failures as actual observations, not assumptions about whether a child will like the result.

| Check | Pass condition |
| --- | --- |
| Scale | Projected unbuffered width `60 ± 0.01 CL`, placeholder length `1 ± 0.001 CL`; both axes use one scale. Recompute after a clean build. |
| Location | Check at least 12 control points distributed across all four extremities and the interior. For unchanged features, generated placement is within one grid cell of the transformed input. Report independent reference differences separately; investigate unexplained offsets over 1 km. |
| Shape and drainage | No missing principal river or named water body from the brief, disconnected main Delta branch, spurious lake outlet, inverted flow or floating water. Sample upstream/downstream elevations, lake perimeters and coast joins. Review source-to-display simplifications. |
| Drive | At 30, 60 and 120 render FPS, a 10-second straight cruise from full forward speed covers `20 ± 0.1 CL` on the same flat test surface. Full reverse covers `10 ± 0.1 CL`. No travel at neutral after stopping. Test turning radius, braking distance, signed reverse yaw and zero-speed steering. |
| Touch | Drive with both fingers in either order. Release one, swap thumbs, interrupt with a system gesture, rotate the phone and resume the tab. No stuck throttle, residual turn, page scroll or accidental movement. Keyboard produces the same steering direction. |
| Grounding | Inspect slow passes across tile seams, ridges, valleys, water edges and a steep slope. No flicker, jumps, visible gaps beneath wheels, buried chassis, camera going underground or sudden 180° turn in reverse. |
| Exterior | Cross and return on a western land border, the Prut and the Danube; reach the Black Sea and turn back. At the outer limit, reverse or turn inward immediately. The country boundary itself never stops the car. |
| Scope | A clean build opens directly into the driveable test. No cities, props beyond the car, decorative vegetation, landmarks, animals, roads, permanent map UI or finished art. Works without requests to external map services. |

**Drive these routes by hand** on a narrow phone and desktop. Use separate inspection starts rather than inventing roads or auto-driving the car:

- Brașov basin → a mountain approach → reverse on a slope → turn back to the basin.
- Southern Transylvania → Olt corridor → southern plain. Check that the valley cuts across the range.
- Oradea area → western edge → blank fields → turn back. Compare both sides of the line.
- Drobeta-Turnu Severin area → Iron Gates water → return to the Romanian bank.
- Tulcea → Delta channels → Black Sea. Compare the three outlets in the inspection view; test floating and shore re-entry.
- From central Romania drive toward at least one off-axis edge with both thumbs, then repeat while reversing. A player should be able to tell which end is the front without text.

**Deliver:** setup and rebuild commands, input/data notes and attribution, measured extents and drive results, a north-up country capture, mountain and Delta close-ups, one border crossing and a short two-stick driving clip or equivalent frame sequence. List any unresolved inaccuracies. Ask for review of **shape, relief height, water readability, driving and camera**. Do not start milestone 2 automatically.

## Milestone 2 — map and relocation

Reuse the geographic transform and surface. Add a full-screen orthographic map with a fitted country, small border margin, compass, position and heading. Use the actual rendered map rectangle for hit conversion; account for safe areas, zoom and pan. A map drag/pinch must never become a teleport. Freeze and clear controls while switching views.

- Implement `Explore → Map → Explore` as explicit states. Preserve traveler, heading and zoom when closing without selection. Keep the country reachable when the traveler is outside it.
- Add free-point arrivals first. For future named arrivals, sample candidate viewpoints on several bearings and distances. Reject invalid water, wrong bank, collisions, occlusion and off-screen bounds. Prefer the closest clear view showing both subject and traveler. Do not solve crowding by permanently widening the camera.
- **Gate:** round-trip known east/west and north/south points at three map scales, including portrait and landscape. Cross-check with rendered water and land. Test rapid mode toggles, tap after pinch, outside-margin taps, safe return from the sea, and the selected location on the first Explore frame.

## Milestone 3 — two explorers

Introduce one shared traveler state containing position, heading, surface, active mode and view, with separate car and bear movement logic. Replace the test car without changing the 1 CL scale. Add the bear's grounded gait and swimming, either-thumb walking, optional tap-to-walk, distinct greeting cycles and the illustrated selector. Save preferences, not a live throttle or pending gesture.

- Switch safely on land, hills, water and in Map. Clear both pointers and any old destination. Do not reset the camera or trigger a nearby encounter.
- Set camera composition and touch targets for both characters. Use landmark-size test silhouettes only in a separate development viewer if needed.
- **Gate:** drive, reverse, switch, walk, swim, jump on the map and switch back. Verify safe placement, independent animations, preserved selection after reload and keyboard/touch parity. Check with sound off.

## Milestone 4 — one finished route before mass production

Build a short representative corridor: **Brașov → Bran → Sinaia/Peleș**, with the nearby Bucegi landform and a Carpathian forest encounter. This is a set of destinations, not a forced route. Use final-quality representative art, a real city cluster, a mountain attraction, an animal, sparse vegetation and an optional mapped road. Include one riverbank and one constrained arrival.

Each content record needs a stable ID, category, source coordinate, reference/credit, Romanian and English name, true map anchor, display offset, footprint, valid surfaces, model, viewing angles, arrival candidates, two reaction variants, and a short sourced fact. Check footprint and visibility at all zooms before accepting a model.

Use one shared tap/contact dispatcher. Prioritize actual visible hits, latch contact until separation, prevent repeated overlaps and keep both controls responsive. Give the player an answer to the discovery without taking over the camera. Attach solid volumes only to visibly solid parts. Keep a clear passage between neighbors and solve cramped sites with smaller silhouettes and better viewpoints, not false geography.

**Gate:** from both explorers, approach, bump, hold, back away, tap twice, change zoom, leave and return via Map. Both responses must be distinguishable without sound. Inspect every approach on a narrow phone. Have someone unfamiliar try finding a place by its silhouette. Approve this route's style, density and performance before proceeding.

## Milestone 5 — populate Romania

Treat the tables in the brief as the single inventory. Count the milestone 4 sites toward the final totals. Produce in geographic batches so the result can be driven, not just inspected as isolated models.

| Batch | Focus | Review before continuing |
| --- | --- | --- |
| Central and south | Transylvanian towns, Făgăraș, Olt and Argeș corridors, București and the plain | Crowded sights and hairpins; preserve valleys, views and real river crossings. |
| West and southwest | Crișana, Apuseni, Banat, Hunedoara, Oltenia and the Danube gorge | Contrast city silhouettes, caves and forest edges; verify bridge and boat clearance. |
| North and east | Maramureș, Bucovina, Neamț, Iași and the eastern foothills | Distinguish wooden and painted architecture, avoid impassable forest walls, verify rail and gorge cues. |
| Lower Danube and coast | Bărăgan, Galați, Dobrogea, Delta and Black Sea | Preserve low relief, distributaries, lagoons, reed beds, amphibious approaches and visible harbor scenes. |

Instance repeated plants and houses. Place them from habitat data and a deterministic seed with exclusions for open water, town squares, important sightlines and arrival areas. Keep scenery distinct from tappable subjects. Keep major roads optional to follow, visually subordinate to rivers, and geographically grounded. Preserve the approved bare terrain as a regression view.

**Gate:** validate **14 cities, 24 attractions and 10 wildlife targets**, 48 unique IDs, at least 96 distinct response slots, correct region and surface, a reachable approach and a usable map arrival per target. Inspect near collisions and overlapping symbols individually. Verify every natural feature uses the existing terrain rather than a duplicate landform. Resolve geographic or rights concerns before release.

## Milestone 6 — character, atmosphere and clarity

Add the localized map hierarchy, one-line place details and preferences, then regional weather, ambient reactions and sparse sound. Make one location memorable before multiplying effects. Share a quiet interval between prominent events. Sky layers must be occluded by the actual terrain and models. Keep audio off until the first gesture and test long drives for fatigue.

**Gate:** switch languages, explorers and zoom levels mid-trip; inspect the same place in both languages, with names off, reduced motion and sound muted. Check dense labels and state restoration after reloading. No text is necessary for basic exploration. Verify imagery, facts, music, field recordings and fonts have documented reuse rights.

## Milestone 7 — ship a stable small game

- Package static assets under a relative base path. Version the offline cache as a complete release. Test initial online startup, interrupted update, offline restart, distant map jumps and recovery after the tab is backgrounded.
- Measure first-play and full transfer separately. Profile frame times as well as average FPS: cold opening, first map, return from map, forest, city, fast driving, water and night. Use actual device measurements when available. Do not present software-renderer or emulation FPS as physical-phone performance.
- Prioritize visible models and terrain. Hide incomplete assembly, warm required shaders before a transition, and only animate a real map-to-ground camera move if it stays smooth. Use instancing, culling, map-specific detail and pooled effects before sacrificing silhouettes or control responsiveness.
- Keep fast deterministic geography and movement checks separate from browser journeys. Maintain a small smoke set, a representative everyday browser set of roughly half the cases, and a complete regression suite available on explicit request. Include all 48 destinations in the full suite. Record precisely which devices, tests and routes ran.
- **Release gate:** meet the product acceptance criteria or list specific misses. Review on a 360-pixel-wide phone, a larger portrait phone, landscape, and desktop. Observe a real child with appropriate adult supervision if available; otherwise mark that validation unperformed. Ship credits, setup and rebuild instructions, controls and known simplifications.
