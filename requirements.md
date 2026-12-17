# Tiny Romania — game requirements

**Handoff prompt for a new repository.** Build an original, full-screen 3D exploration game about Romania. This file describes the finished game. Follow [the implementation plan](implementation-plan.md) in order. **For the first delivery, implement only milestone 1:** real terrain, water, a crossable border, a plain car and working driving controls. Stop for a geography and driving review before adding anything else.

The project must work independently. Do not assume access to Tiny Earth, its code, assets, build tools or conversations. Tiny Earth is the reference for the relaxed pace, friendly miniature world and cause-and-effect interactions. Here the Earth is **not a globe**: the player explores a continuous, geographically faithful, north-up miniature of **one country**.

## 1. What the player does

A seven-year-old can start playing without reading. She sees the Carpathians ahead, steers toward a pass, follows a river, notices a red roof and stops to see what it does. A tap makes the place respond. Another tap reveals something different. She opens the map, recognizes the bend of the mountains and jumps to the coast. There is no right route and no finish screen.

The repeated decision is **where to go and how to get there**. Follow a valley for an easy-to-read route, cross the ridge for a view, or use the map to investigate a distant shape. With familiarity, the player can use the mountain arc, river junctions and coast to orient herself and predict what lies beyond a ridge. This is practice in spatial orientation, not a quiz or a claim about learning outcomes.

There are **two separate playable choices**: a small bear exploring on foot and a toy car. The bear is not the driver. Only one is present at a time. No battery, fuel, lives, countdowns, damage, traffic rules, rewards, pressure to return, ads, accounts or tracking. No forced tutorials, required reading or modal facts during play.

**Priority:** recognizable Romania and enjoyable travel first; then memorable places; then wildlife and finishing touches. If a decoration makes a river harder to follow, hides the player, or falsifies a real location, change the decoration.

## 2. The country is the game board

### Scale and coordinates

- One world unit is **one toy car length (CL)**, measured bumper to bumper, including the final model. Romania's projected westernmost to easternmost extent is **exactly 60 CL**. Do not include the surrounding fields, offshore water, camera margin or labels in that measurement. It is the width of the bounding box of the national footprint, not a specific driving route.
- Use a single local metric projection centered on Romania. Recommended: Lambert azimuthal equal-area centered on 46° N, 25° E, WGS84, with easting to the right and northing up. Use longitude, latitude input order explicitly. Do not stretch longitude and latitude separately, force a square, or use a background map as the terrain.
- Derive one horizontal scale from the projected national boundary, including the Delta and land islands, excluding territorial sea. Preserve the resulting north–south extent and relative spacing. The map, meshes, water, routes, player, labels, collisions and tap selection all use the same transform. Use a right-handed 3D scene with +X east, +Y elevation, −Z north.
- Real distances are compressed: a toy car spans roughly a dozen real kilometres. **Geographic positions are factual; models are symbolic.** Mountains need controlled vertical exaggeration, narrow rivers need readable widths and buildings need distinct silhouettes. None of these licenses moving a town across a river or reshaping Romania to fit a car.
- Keep original coordinates, source elevations in metres and display geometry separate. Document all adjustments. A place pin marks the real feature; a safe arrival point is not a substitute for its coordinates. This is an exploration toy, not a navigation tool.

### Relief

Use a real elevation model. From the full map, Romania should be recognizable even with borders and labels hidden. From ground level, a child should be able to tell a mountain pass from rolling hills or a flat floodplain.

| Area | Geography that must survive simplification |
| --- | --- |
| Carpații Orientali | A broken eastern arc, with the northern ranges, depressions and the bend around southeastern Transylvania. Keep the valleys open, not a continuous wall. |
| Carpații Meridionali | High east–west ridges including Bucegi, Făgăraș, Parâng and Retezat. Preserve the Olt crossing and the Jiu valley. Moldoveanu, 2,544 m, is the highest summit. |
| Apuseni and western mountains | A separate, lower and deeply cut western mass; leave the Mureș corridor legible. Do not close the mountains into a ring. |
| Transylvania | The rolling interior plateau, basins and river valleys, including the Brașov depression. Not a flat bowl, lake or high solid block. |
| West, south and east | Broad low western plains, Banat, the Romanian Plain south of the foothills, Subcarpathian hills and the undulating Moldavian Plateau. Keep the transition from plain to ridge gradual. |
| Dobrogea and the Black Sea | Lower relief east of the Danube, the old Măcin hills, lagoons, beaches, a real coastline and open water to the east. The Delta is low, branching and wet, not a mountain or a single blue triangle. |

Start with sea level at 0 and the highest ridge about **1.8 CL** above it. Treat that height as a proposed visual tuning value, not a real-world vertical scale. Keep the relief proportional and continuous; preserve valleys and local high points when reducing the data. No random mountain generation, isolated spikes, faceted ridgelines, floating platforms, visible tile seams or walls along the border.

### Water and watersheds

- The **Danube / Dunărea** enters at the western end of the Iron Gates sector, follows much of the southern boundary, turns north past Cernavodă toward Brăila and Galați, then runs east toward Tulcea and the Black Sea. Preserve the major bends, islands where legible, and the Chilia, Sulina and Sfântu Gheorghe branches. Do not trace the entire southern border as if it were all river.
- Preserve at least the **Mureș, Olt, Someș, Crișul Repede, Crișul Negru, Crișul Alb, Timiș, Bega, Jiu, Argeș, Dâmbovița, Ialomița, Siret, Bistrița, Prut and Buzău**. Preserve direction, major confluences, outlets and crossings. The Mureș and Someș leave Romania to the west; do not route them directly south to the Danube inside the country. The Prut follows much of the eastern boundary. The Dâmbovița reaches the Argeș; the Bistrița reaches the Siret.
- Include the **Izvorul Muntelui (Bicaz), Vidraru, Porțile de Fier I and Stânca–Costești reservoirs**, the **Razim–Sinoe lagoon complex**, and **Siutghiol, Techirghiol, Lacul Roșu, Sfânta Ana, Bâlea and Bucura**. Preserve the difference between reservoirs, lagoons, salt lakes, crater and glacial lakes. Keep small lakes geographically anchored even when their outlines need a minimum display size.
- Visually distinguish rivers, still lakes, wetlands, shallows and open sea. Rivers meet lakes and the sea without gaps; major streams descend or run level. Water must not climb ridges, hover, flicker against dry land or end abruptly at a tile edge. Water surfaces sit at local levels, not all at sea level. Rivers on or crossing the border remain continuous.
- On the final surface, add subtle current, shallow bottoms and a little shore wash. Tiny tributaries can be painted into the surface; primary rivers and lakes must also be detectable by the travel sampler. No exaggerated roaring waves or constant splashing.

### What lies outside Romania

The national border is **visible and freely crossable in both directions**. Let the actual land continue gently into pale cream, low-detail empty fields. Fade saturation outside the line over about 1–2 CL, not inside Romania. Maintain the shoreline, shared waters and relief continuity; do not bleach the Black Sea into a field. Do not add foreign cities, encounters or labels. Use a quiet boundary line and a slight material change, not fences or a vertical cut.

Provide at least **4 CL of traversable space outside** the frontier, measured from the nearest boundary. Beyond it, fade the scenery into the same pale distance and smoothly resist only movement farther away. Reversing, steering along the edge and returning must always work. No visible abyss, invisible barrier at the national border, wrapping, forced camera spin, surprise teleport or scolding. Keep enough background beyond this playable margin for the widest camera. On the full map show the player even just outside the country, with Romania still easy to find.

## 3. First playable milestone — strict scope

Open on a verified dry, gently sloping point in the **Brașov depression**, looking toward the Southern Carpathians. Use the terrain to choose the final safe position, not a guessed city-center coordinate. In the first build there is **no visible city**. The player should recognize the shape of the mountains and be able to steer immediately.

**Include:** the complete correctly scaled national surface, minimal elevation colors and neutral lighting, border and exterior, rivers, lakes, Black Sea, plain one-unit test car with an obvious front, both drive controls, keyboard equivalents, a steady chase camera and a development-only whole-country inspection view. Use simple terrain shading, not finished textures. A debug readout of coordinates, elevation, surface type and scale is useful but must be switchable.

**Exclude:** finished car art, bear, player selector, production map and place picker, streets, roads, bridges, buildings, city markers, landmarks, vegetation, animals, reactions, facts, sound, weather, day/night, onboarding, loading animation and installation polish. Do not add temporary cubes for future attractions. The only visible test prop is the car. No work on these later systems until the terrain review.

## 4. Travel and camera

### Toy car

- Left thumb: a **vertical** spring-centered throttle. Up drives forward; down brakes then reverses. Right thumb: a **horizontal** spring-centered steering stick. Left/right turn the front wheels. Make their different jobs clear with axis-shaped tracks, a raised thumb pad and simple chevrons. Neither stick is a duplicate of the other.
- Both sticks work simultaneously in either touch order. Each owns its pointer until release or cancellation. Releasing the steering stick recenters steering without cutting power; releasing throttle coasts briefly to a stop without changing heading. No keyboard, gesture or second finger may steal an active stick. Stop safely on focus loss, backgrounding or rotation.
- Drive relative to the car's nose, not the screen. Steering at rest can turn the wheels but must not spin the car. When reversing with the wheels pointed right, the rear moves to the right and the nose turns left. Cross zero speed before changing direction. Use a small dead zone and a smooth low-speed response.
- Initial tuning: forward **2 CL/s**, reverse **1 CL/s**, full-lock turning radius about **1.5 CL**, neutral stopping distance at full speed at most **0.5 CL**. A straight unobstructed 60 CL run at cruise takes 30 seconds. These are playtest defaults, not a race or target time. Avoid sliding, drifting or punishing steep slopes.
- Desktop: Up/Down or W/S for throttle and reverse, Left/Right or A/D for steering. On touchscreens keep both controls above device safe areas, comfortably thumb-sized. Show feedback immediately and avoid covering the center. No gas, gear, brake or reset buttons needed.
- Use a toy-like ability to cross water, **not realistic driving advice**. In milestone 1 the placeholder simply floats on the water surface and remains steerable. In the final game the car unfolds little floats and its wheels paddle. Blend entry and exit smoothly. No drowning, stranded cars or mandatory bridge hunts. All traversable dry land is available off-road.

### Bear on foot

- A separate soft brown bear with a recognizable silhouette, warm expression and a personal travel detail such as a woven scarf. It walks independently, never sits inside the toy car. Keep the bear large enough to read without hiding the world.
- Either lower thumb stick can guide the bear in any screen-relative direction, like Tiny Earth's mouse. The first stick touched wins. Release stops the bear. Arrow keys or WASD work diagonally without a speed boost. Face travel, not a fixed compass heading. Start around **0.95 CL/s**. Wade in shallows and paddle in deeper water.
- Tap visible ground to walk there, or tap a new point to replace the destination. A small fading dot marks the goal. Detour around solid models. Manual steering cancels the route. This assisted walk is for the bear; the car remains under direct driving control.
- Switch via illustrated **Bear / Urs** and **Toy car / Mașinuță** choices in Settings. Stop movement, cancel held inputs and auto-walk, retain position, heading, zoom and surroundings. If the new footprint does not fit, shift only to the nearest safe position on the same side of any bank or border. Preserve water state. Remember the choice locally. Default to the car on a fresh installation.

### View and comfort

- Render an upright three-quarter view across real relief. Frame the player horizontally centered and near **60% down the screen**, leaving the route ahead visible. Aim for about **12–16% of portrait height** for the player at Normal, measured on level ground. Keep the car nose and terrain beyond it visible together.
- The car camera follows its heading smoothly with no roll, abrupt steering snaps or 180° flips in reverse. Give a little more room behind in reverse. The bear camera stays steady while walking; a stopped horizontal swipe looks around. Match motion to the ground touched, reduce sensitivity at high zoom, and stop immediately on release. No automatic orbit.
- Final game: Wide, Normal, Close and Detail views. Pinch one step at a time or select in Settings. Keep the player centered, prevent clipping on slopes and preserve heading and location. Let high ridges interrupt the skyline naturally. Place sky effects **behind** the terrain. Keep vegetation from hiding the player. The view must not lurch when entering water or crossing a tile seam.
- A joystick gesture, pinch, map pan or camera drag never also triggers a tap. Handle interruption and touch cancellation. Support reduced motion throughout. Never hide a required control behind a notch or keyboard focus indicator.

## 5. Full-screen map, not a globe

Use an upper-right Map button to stop travel and pull up a full-screen, north-up view of the **same Romania**. Initially fit the whole national shape with padding and no distortion in portrait or landscape. Include shaded relief, waterways, coast, boundary, a clear player marker with heading, and a small north cue. No miniature planet, scrolling website, embedded online tiles or separate artist-drawn coordinate system.

1. Pan, pinch or wheel to inspect without moving the explorer. Keep zoom and pan bounded so the country cannot be lost. Provide a fit-country action and a clear return button. Show the most important names first; reveal smaller towns, rivers, peaks, lakes and sights as space permits. Avoid overlaps, especially in the Prahova Valley, around Brașov and in the Delta.
2. Tap a valid map point to travel there. Tap a place symbol to arrive **beside** the subject at a safe viewing distance. Check the selected zoom, actual screen shape, terrain, model bounds, trees and player silhouette. The subject should fit, not sit behind the bear or get cut off by the phone edge. A drag or pinch ending on a marker does not select it.
3. Keep the current explorer and Explore zoom. Free-point jumps retain heading; named arrivals face the subject. Land on the appropriate surface, never inside geometry. Accept Romanian land and water and the supported exterior margin; ignore blank space beyond it. A map jump is not physical contact and never fires a reaction.
4. Return without selecting to restore the same position, heading, view and zoom, stopped. No queued steering. In reduced motion use an immediate change. Provide keyboard pan, zoom, selection and cancel equivalents.

**Optional inspection, not compulsory reading:** allow map labels and an unobtrusive place-name caption in Explore to be toggled independently. A child can inspect a named place for its short type, region and one verified sentence in either language, then dismiss it without moving. Keep the ordinary map tap for travel unambiguous. Show real distances or heights only with units and verified data, never infer them from exaggerated relief.

## 6. A place-led world: 48 interactive discoveries

Target **14 city scenes + 24 attractions and natural features + 10 wildlife encounters = 48 distinct targets**. Neither playable character counts. Separate models at a site, city houses, river reaches, background birds, greetings and weather do not inflate the count. The following is a proposed, geographically distributed launch catalogue. Verify names, positions, silhouettes and facts from reliable sources before asset production. Rebalance a crowded site rather than invent space or move it to another region.

### Cities — 14

Build compact clusters of two to five shapes around a distinctive feature, not fourteen recolors of a generic tower. Leave streets and squares legible and passable. A whole city scene has one interaction target. Use human-scale details sparingly and avoid modern clutter.

| City | Silhouette and first response |
| --- | --- |
| București | Ateneul Român's round dome and portico; a short musical phrase rises as the windows glow. |
| Brașov | Piața Sfatului and the Council House tower below Tâmpa; a clock chimes and pigeons lift. |
| Sibiu | Broad tiled roofs with eyebrow dormers; the roof “eyes” blink in sequence. |
| Cluj-Napoca | Piața Unirii and the tall St Michael's spire; bells answer across the square. |
| Oradea | Art Nouveau façades and the Black Eagle passage; colored glass catches the sunlight. |
| Timișoara | Pastel Piața Unirii façades and a small nearby tram vignette; the tram rings and passes. |
| Alba Iulia | Alba Carolina's star-shaped fortifications; a trail of light traces the bastions. |
| Sighișoara | The Clock Tower and stepped citadel roofs; a little clock figure turns into view. |
| Baia Mare | Turnul Ștefan and the old square; the clock hands move and a bell answers. |
| Suceava | The seat fortress and stone approach; small flags rise over the walls. |
| Iași | Palace of Culture's clock tower and symmetrical wings; the façade lights from the middle out. |
| Craiova | Nicolae Romanescu Park's lake and suspension bridge; reflections ripple below the bridge. |
| Galați | A Danube promenade with ships; a little vessel gives a low toot and moves away. |
| Constanța | The seafront Casino's shell window and curved gables; a wave curls along the promenade. |

### Attractions and natural features — 24

| Place | What must read at toy scale; signature reaction |
| --- | --- |
| 1. Castelul Peleș, Sinaia | Garden façade, clock tower and timber galleries; silhouettes dance behind warm windows. |
| 2. Castelul Bran | Uneven white walls and steep red turrets on rock; a lit window moves from tower to tower. |
| 3. Castelul Corvinilor, Hunedoara | Long raised bridge and conical towers; the gate opens and lanterns light the bridge. |
| 4. Cetatea Deva | Hilltop ruins; a small cabin climbs the hillside in a stylized funicular scene. |
| 5. Salina Turda | A brief cutaway reveals the underground wheel and salt chambers; do not place a giant wheel above ground. |
| 6. Peștera Scărișoara, Apuseni | A shaded opening; a cool glow reveals a scalloped ice formation. |
| 7. Cimitirul Vesel, Săpânța | Respectfully painted blue wooden crosses; a soft sweep reveals carved floral colors. |
| 8. Bârsana, Maramureș | Tall, narrow timber roofs of the monastery complex; a quiet bell and drifting petals. |
| 9. Mocănița, Valea Vaserului | A tiny steam train follows a short valley curve and sends up soft puffs. |
| 10. Mănăstirea Voroneț | Blue painted exterior and projecting eaves; a warm glint travels across the painted wall. |
| 11. Cetatea Neamț, Târgu Neamț | Long arched approach to thick stone walls; lights follow the approach. |
| 12. Cheile Bicazului | A road and stream between tall rock faces; a small echo travels between the walls. |
| 13. Lacul Sfânta Ana | A forested crater basin and still water; a single ring expands across the reflection. |
| 14. Lacul Bâlea and Transfăgărășan | Alpine lake and hairpin bends; a tiny traveler winds up the pass. One combined encounter. |
| 15. Sfinxul din Bucegi | A recognizable rock profile from the arrival side; a moving cloud shadow reveals the face. |
| 16. Barajul Vidraru | Curved dam at the real end of its reservoir; a shimmer moves across the impounded water. |
| 17. Coloana fără Sfârșit, Târgu Jiu | Repeating sculptural modules; light climbs them in sequence. Verify applicable artwork rights before modeling. |
| 18. Cazanele Dunării | The Danube passing through steep rock walls; a boat and its wake trace the narrows. |
| 19. Vulcanii Noroioși, Berca | Small gray mud cones; a bubble rises and gently collapses, never a lava eruption. |
| 20. Delta Dunării | A branching-channel viewpoint near Crișan; reeds part and reveal a gliding boat. |
| 21. Cetatea Histria | Low walls by Lake Sinoe; a faint reconstruction briefly outlines the old port. |
| 22. Farul vechi din Sulina | The old lighthouse; a slow, gentle sweep across the maritime scene. |
| 23. Podul Anghel Saligny, Cernavodă | Long metal spans over the Danube; a little train crosses. Keep the channel open. |
| 24. Cascada Bigăr, Cheile Nerei–Beușnița area | Model the present-day stream and rock form after the 2021 collapse, not the former intact ledge. A soft burst of foam follows the water. |

### Wildlife — 10

One independently interactive animal or family group per row. These are representative habitats, not precise wild animal locations. Keep wildlife separate from the playable bear. No chasing, feeding, frightening behavior or harm.

| Animal | Habitat and signature behavior |
| --- | --- |
| Chamois / capră neagră | Rocky Făgăraș ledge; hops to a nearby shelf, then looks back. |
| Red deer / cerb | Eastern Carpathian forest edge; raises its head and flicks its ears. |
| Lynx / râs | Quiet forest in the Carpathian foothills; peeks around a trunk and stretches. |
| European bison / zimbru | Țarcu Mountains foothills; shakes its shaggy coat and browses. |
| Marmot / marmotă | Retezat alpine meadow; stands upright and whistles. |
| Fox / vulpe | Transylvanian meadow; tilts its head and pounces into grass. |
| White stork / barză | Village nest in the western plains; clatters its bill and spreads its wings. |
| Great white pelican / pelican comun | Open lake in the Danube Delta; scoops water and drains its pouch. |
| Otter / vidră | A quiet reach of the Mureș; dives and resurfaces downstream. |
| Black Sea bottlenose dolphin / afalin | Open water off the Dobrogea coast; surfaces in an arc with a small wake. |

### Interaction rules

- Tap a visible subject in Explore or gently make contact to trigger the same short response. Give each target at least **two visibly different** responses. First use the table's signature. Second, change the action, not just its color, pitch or loudness. For example, Peleș's dancers give way to a flag unfurling; the pelican folds its wings and preens instead of scooping. No immediate repeat.
- Start visible feedback within 100 ms of recognized input. Reactions last about 1–3 seconds and never block movement. A sustained bump fires once until the player separates. Rapid taps must not stack sounds, flash, reset the vehicle or create a queue. One prominent reaction at a time.
- Resolve hits against the visible subject, not hidden geometry. Give small targets at least a 44 CSS pixel touch area and disambiguate close neighbors. Keep the world point under a tap consistent at all zooms. Solid buildings and large animals allow glancing slides. Use nonblocking trigger zones for water features, bridges and passes. No trapping the car between props.
- Tap the traveler for personality: the bear waves, sniffs the air or shakes water from its paws; the car winks its lights, gives a soft two-note toot or wiggles its wheels. Each may react to nearby discoveries, such as the bear looking up at a stork or the car answering a tram. Never alter position, steering or the route for an animation.

## 7. A miniature Romania, not a generic countryside

- **Art:** warm, softly sculpted storybook miniatures. Rounded shapes, matte painted wood and woven fabric, soft upper-left light, grounded shadows, readable roofs and clear animal profiles. No heavy outlines, noisy satellite textures, stock pins littering the world or harsh low-poly facets. A red-orange toy car with an obvious front and a honey-brown stitched bear are suggested starting designs.
- **Vegetation:** use forest masses plus instanced individual plants. Include at least nine recognizable families: spruce, fir, beech, oak, birch, willow, poplar, orchard fruit trees and reeds. Add alpine grass, hay meadows, sunflower fields and Delta water lilies where appropriate. Keep the alpine zone above the tree line open. Do not scatter conifers across the Delta or cover all farmland with forest.
- **Regional character:** Maramureș timber gates and haystacks; Bucovina painted details; Transylvanian tiled roofs and fortified silhouettes; Banat and Crișana village streets; Oltenian hills and orchards; southern grain fields; Moldavian vineyard slopes; Dobrogea steppe, reeds and sea. Use references, not stereotypes. Background villages and roads are scenery, not extra targets or barriers. Main roads and bridges should follow documented corridors; do not imply every track is a real road.
- **Living details:** wind combs grass, blossoms drift over orchards, cloud shadows cross the plateau, snow briefly catches on high ridges, a heron lifts from reeds and a wave leaves a bright rim. Only one noticeable moment at once with long quiet intervals. No effects drawn across the foreground when they belong behind the hills.
- **Audio:** gentle steps and tires change with surface. Short animal calls, distant bells, a train or water give each area a voice. Leave real silence. No continuous engine whine, surf loop or soundtrack. Start only after interaction, mute immediately and remember the choice. Use local original or licensed recordings with credits. The game works without sound.

## 8. Product and release constraints

- Mobile-first full-screen browser game, also playable with mouse and keyboard. Suggested stack: TypeScript, Three.js, WebGL2 and Vite, static hosting under a project subpath. No runtime maps, tracking, location permission or external asset services. Prepare licensed geodata and models offline. Keep versioned datasets and authored placements independent of the renderer.
- Small Settings panel at upper left, Map at upper right, two unobtrusive thumb controls below. Preserve a clear middle. Use high-contrast icons, visible keyboard focus, checked states not distinguished by color alone, and 44 CSS pixel minimum targets. Support portrait and landscape, browser bar changes, notches and reduced motion.
- English and Romanian, correct diacritics, locally stored preferences. Default to Romanian for a Romanian device and English otherwise. Preserve Romanian place names on the map; translate descriptors and short facts. No reading required to travel. Optional day/night, steady daylight by default. Restore preferences without moving the traveler.
- Final release: installable offline after a complete online visit, with an original app icon. Reveal a complete first landscape, not one object at a time. A short genuine Map-to-Explore transition is acceptable; no artificial delay or fading enlarged screenshot. Do not introduce this during milestone 1.
- Proposed budgets: first playable transfer under **8 MB**, complete installed release under **25 MB**, at least **30 sustained FPS** on a representative midrange phone and 60 on capable devices. Measure cold start, first turn, first map opening, sustained travel, crowded scenes and worst frame times. Report real-device and emulated results separately. Reduce distant detail, effects and shadow cost before sacrificing controls or geography.

## 9. What counts as done

1. **Geography:** an independent overlay and measured controls confirm the outline, uniform scale, ridge arc, major basins, Delta branches and drainage. No false connections, dry channels through reservoirs or new land offshore. Keep a short, honest record of simplifications.
2. **Freedom of travel:** both explorers can reach every region, traverse water, leave and return across land and river boundaries, and recover from awkward positions. Verify steering, reverse, swapping, control cancellation, frame-rate independence and grounding.
3. **Map:** select known points across the country, return without selecting, and jump beside every encounter. No incorrect side of a river, hidden player, obstructed target, accidental jump or tiny unreadable label pile.
4. **Content:** exactly 48 distinct launch encounters, each with a verified location or habitat, safe approach, clear silhouette and two distinct reactions. Check each by tap and contact. Verify at least one meaningful visual difference per region with the sound off.
5. **Comfort and reliability:** test on a narrow phone, a larger phone, landscape and desktop; complete one offline journey. Check both languages, settings, cold load, repeated map visits and reduced motion. A child should be able to drive, reverse, find the bear, visit a landmark and return from the map without coaching. State when no child or real phone has been available.
