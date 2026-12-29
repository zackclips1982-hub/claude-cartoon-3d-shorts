# All parts

Units are metres, y is up, the lens usually looks towards -z. 30 frames a second. `films/penny` and `films/hotel` use most of this.

## When: words and frames
`"penny"` first use, `"penny#2"` second use, `"penny+6"` six frames later, `"start"`, `"end"` (the film; `"end#1"` is the spoken word), or a frame number. `at("penny")` gives the frame. Small tools in `engine/path.ts`: `ramp(f, a, b)` 0 to 1 softly, `pop(n)` snaps in and settles, `lerp`, `smooth`, `easeOut`, `easeIn`, `hash(i, s)` fixed random.

## plan.ts
```ts
export const plan: Plan = {
  title: "...", start: "lamp",
  stops: [
    { on: 0, place: "shop", pos: [0.4, 1.6, 3.2], look: [0.8, 1.4, 0] },      // first picture
    { on: "coin", pos: [1.2, 1.5, 1.1], look: [1.2, 1.5, 0], go: 18, blur: 9 }, // fly there, land on the word
    { on: "city", place: "street", light: "day", pos: [...], look: [...] },     // another place: blends in
  ],
  hits: [["crash", 1.5]],                                   // short shake
  music: { mood: "sneaky", key: "D", bpm: 108, parts: [["start", 1], ["crash", 3, "storm"]] },   // energy 1 to 3
  sounds: [["coin", "coin", -7], ["thud", "crash", -3]],     // name, word, loudness (0 = as loud as the voice)
  beds: [["crowd", "city", "crash", -24]],                  // long sound from .. to
};
```
| Stop field | Meaning (normal value) |
|---|---|
| `pos`, `look` | where the lens is, what it looks at; may also be `(f) => [x, y, z]` to follow something. Write that formula in plan.ts or a small file without three.js, and use it in sets.ts and film.ts too |
| `fov` | 40; 46 to 50 wide |
| `go` | frames of the flight (18) |
| `bow` | `[sideways, up]` metres the flight swings out |
| `blend` | frames of the blend (12 when the place changes); also works inside a place |
| `cut: true` | hard cut, very rare |
| `drift` | slow push while waiting (.0022), negative pulls out |
| `light`, `lightIn` | `day golden storm night lamp dawn`, frames of the change (20) |
| `blur`, `focus` | softness of far things (5), what is sharp (the look point) |
| `roll` | tilted picture in radians, for danger |

**Music moods:** sneaky, grand, cosy, storm, march, bouncy. Keys C to B with # or b; the mood decides major or minor.
**Captions** come by themselves; `captions: false` turns them off.
**Effects:** whoosh swish pop boing thud crash crack coin clink coins tick tock clunk bell ding creak squeak step steam splash roll riser thunder flash shine slide sad. `{ pitch: 1.3 }` works for pop boing thud coin clink tick tock clunk bell ding creak squeak shine slide sad.
**Beds:** wind rain crowd gears clock sea fire engine birds.

## sets.ts: a place
```ts
const shop: Place = ({ b, bx, at, move, lamp }) => {
  bx(-3, -0.2, -3, 3, 0, 3, planksM("floor", "#b98f62"), 2.5);   // box from corner to corner, material, size of the pattern
  b.add(cyl(0.2, 0.3, 1, 14), gold(), mv(1, 0.5, 0));   // any three.js shape
  lamp([0, 3, 1], "#ffb45e", 7, 1.5);                   // pool of light, at most four in a place
  const wheel = move((q) => q.add(gear(0.8, 24), gold()));   // a part that moves
  return ({ f }) => { wheel.rotation.z = f * 0.05; };   // runs for every picture
};
```
- **Shapes** for `b.add` (`engine/props.ts`): `cyl cone sph bar gear stairStep slab side face`. Placing: `mv(x, y, z)`, `sc(x, y, z, sx, sy, sz)`, `bar(from, to, thickness)`.
- **Ready things**, called alone: `shelf(b, bx, x, y, z, width, rows, seed)` with bottles and books, `crate(bx, x, y, z, size)`, `blades(b, x0, z0, x1, z1, count, height)` real grass, `lampPost(b, x, z, h)`, `lamp3(b, x, y, z)`, `arch(b, x, y, z, w, h, rim, pane)`, `vault(b, r, sp, zBack, zFront, m)`, `stones`, `rocks(b, x, y, z, n, w, h)`, `wheel(b, x, y, z, r, m, m2)`, `coinPile(b, x, y, z, n)`, `sack(b, x, y, z, size)`, `framed` and `picture` (these two take `bx`).
- **Materials:** `wood woodD boards bricks stoneM floorM walnut walnutD iron gold cream trim white dark red teal cloth grass cobQ brk strata bulb pane`; own colours `planksM("key", "#hex")` (boards in any colour), `flat("key", "#hex")` (matte) and `glow("key", "#hex", 0.2)` (never too dark); own pictures `mapped("key", w, h, (g) => ...)` with normal canvas drawing. `shiny(material)` makes polished metal. **One key = one look**: a second colour needs a second key, and plain names such as stone, brick, iron, gold, teal are taken, so start your own keys with the film's name.
- **Outside** (`engine/geo.ts`): `house(b, x, z, turn, width, depth, height, style 0-7)`, `prop(b, {}, "tree_default" | "tree_cone" | "plant_bush" | "hedge", x, y, z, height)`, `quad` for ground.
- **Painted patterns** (`engine/paint.ts`): `boardsHD(key, colour) planksHD beamHD stoneHD brick cobbleHD grassHD`; repeat with `rep(texture, x, y)`, wrap with `lit("key", () => texture, glow, tint)`.
- People are 1.7 m tall. Doors 2.2 m, tables 0.8 m, rooms 5 to 6 m high look best.

## film.ts: the people
`startFilm(plan, voice, { places, cast })`. `cast(c)` runs for every picture.
```ts
const BAKER: Outfit = { jacket: "#1f8a86", pants: "#3d3550", boots: "#2b2230", hat: "toque", apron: "#f4f1ea" };
c.stand("baker", BAKER, [0, 0, 0], {
  face: [[0, "neutral"], ["crash", "shock"], ["crash+20", "squint"]],   // moods change on words
  hands: [[205, 570], [430, 330]], hold: [null, ["cup", 0, 0]], hop: 0,
});
```
- **Hands** are points on a 600 x 1000 drawing: soles at y 975, hips 600, shoulders 430, middle of the face (300, 310). With `build: "kid"` shoulders are at 610, the face at (300, 480), hips at 740: add about 170 to y, also to the ready ones. Ready: `HANDS.down up chest hips cheeks shrug`. Move them with `lerp` and `ramp`.
- **Moods:** neutral stern grin laugh whistle nervous shock relief relief_open dazed out squint bite pained hold smile smile_closed lick.
- **Hats:** bald bicorne bonnet bowler bun cap hair kepi lady longhair part shako shako_tall souwester stove tophat toque tricorn updo visor wig.
- **Clothes:** `jacket pants boots belt buttons coat dress cravat bow apron trim specs beard moustache chops hair bag`. Faces are white; `skin` changes that, `build: "kid" | "stout"`. Ready people: `KID PARENT OFFICER RIFLEMAN townsfolk(n) soldier(n)`.
- **In the hand:** mallet onecoin coin watch bag purse news letter cup umbrella spy crowbar pot, as `[name, degrees, amount]`.
- **More:** `look` (-1 to 1), `nod`, `lean`, `turn`, `sit`, `back`, `roll`, `size`, `blink`, `says: [from, to]` moves the mouth with the words. `nod` and `lean` in degrees (3 to 8), `roll` in radians, `hop` in metres. `hold` needs a point for the same hand in `hands`.
- `c.walk(name, outfit, pos, [dx, dz], metresWalked, mood)` drives the legs by the distance, so feet never slide.
- **Effects:** `burst clink puff splash stars sweat` (word, place, size), `spray` drops, `glow(pos, width, "255,214,120", 0.5)` around lamps (colour as three numbers), `notes`, `zeds`, `speed`.
- **Own flat things:** `c.sprite(key, w, h, draw, pos, width, { rot })`; with legs and shadow: `card(...)` once, then `c.figure(...)`. `draw` gets a pen: `ell(x, y, rx, ry, fill, line)`, `poly(points, fill, line)`, `stroke(points, width, colour)`, `arc`.
- `c.in("shop")`, `c.past("word")`, `c.since("word", 12)`, `c.f`, `c.at`.
