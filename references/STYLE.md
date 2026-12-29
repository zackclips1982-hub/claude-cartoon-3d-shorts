# What makes this kind of short work

These are targets that work well for this kind of film. `scripts/check.mjs` measures the ones a computer can measure.

## One long flight, not a slide show
- **Fly, don't cut.** 0 to 3 hard cuts in the whole film, only for a shock or a joke. Everything else is a flight inside a place or a short blend into the next one.
- A flight takes 12 to 26 frames, a big one (up a tower, down a shaft) 26 to 50. It starts fast and lands softly; the engine does that. It **ends on the word**.
- After landing, rest 0.7 to 2 seconds with a very slow push in. Never stand completely still.
- A new picture every 0.9 to 2.2 seconds, but only **2 to 6 big swings in 10 seconds**. A big swing is another place, a turn of more than 28 degrees, or a person suddenly twice as big or small. Between two big swings lie calm moves: a little closer, a little to the side, the same people still in the frame. `make.mjs` counts them and names them.
- Blends: 9 to 12 frames, soft. Two sudden changes within half a second feel like a slide show. Carry something through the blend: a round coin becomes a round clock, a rail becomes a rail, the same person stands in the same spot, the movement goes on in the same direction.
- `bow` bends a flight. Straight flights look like a machine.

## Where the camera stands
- Turned 15 to 50 degrees to the wall. Straight on only for round things, impacts and jokes.
- Four to six layers of depth. In half of the pictures something is cut off by the frame close to the lens: a post, a wheel, a shoulder.
- Change the height: from the floor, from above, down a shaft.
- Background soft (`blur` 5 to 9 on faces), sharp for big views (`blur` 0 to 3).

| Picture | Person's height in the frame | Distance at `fov` 40 |
|---|---|---|
| tiny in a big place | 3 to 11 % | 20 m or more |
| wide | 12 to 25 % | 9 to 19 m |
| normal | 33 to 43 % | 5.4 to 7 m |
| medium | 49 to 62 % | 3.8 to 4.8 m |
| hero | 65 to 77 % | 3 to 3.6 m |
| face | head 50 to 73 % of the width | 1.7 to 2.5 m |

Faces sit 25 to 50 % from the top. Keep the zone from 66 to 74 % free of important things: the captions sit there.

## The look
- **People:** paper-white faces with a soft lilac shade on one side, a thick dark outline, simple black eyes with heavy lids, bold brows. Arms and legs are plain dark strokes. Big head, small bean body, one strong clothes colour, one funny detail (hat, tie, apron, tattoo).
- **World:** real and detailed: boards with nails, cobbles, bricks, rivets, shiny metal, grass with single blades, soft shadows in every corner. Its ink lines are thin, so that the thick lines belong to the people.
- **Rooms are full.** Shelves with bottles, plans on the wall, tools on hooks, crates, a ladder, ropes, a lamp. Streets have lamp posts, tubs, stalls, crates. At least eight different things in a set.
- **Sky:** deep blue on top, lighter at the horizon, a few soft clouds.
- **Captions:** one to three spoken words, white with a black edge, at 70 % of the height. The engine makes them. Turn them off with `captions: false` in the plan.

## Light and colour
- A new light every 7 to 8 seconds, for a reason: morning, lamplight, storm, sunset. Three kinds or more in one film.
- Shadows are blue or violet, never grey. Faces stay the brightest thing.
- Strong clothes colours against a calm wall. If the floor is warm, the wall is cool.
- Floors have a pattern with a direction (boards, stones, tiles): it makes the flight visible.

## Acting
- One calm, serious hero. Everybody around them is loud. The joke is the difference.
- The thing on screen changes **1 to 5 frames before** its word. An impact lands on the word. A feeling comes 0 to 5 frames after, a comic face 6 to 15 frames after.
- The second person reacts 2 to 7 frames later than the first.
- Hold a reaction 10 to 25 frames so that people can read it.
- A tiny repeated action (counting coins, polishing the same spot) is funnier than waving arms.
- Impacts: smoke, dust, sparks, splash, a short shake (`hits`). No comic stars all over the place.

## Sound
- The voice starts within the first 0.1 to 0.2 seconds, at 2.5 to 4 words a second.
- One small sound for everything that visibly happens, right on its frame. Long quiet beds for places (wind, wheels, crowd).
- The music changes with the story: thin before a turn, full at the high point, warm at the end.
- The whole film at -14 LUFS, the voice at least 7 LU above the rest.

## The story in pictures
- **First picture:** the odd thing is already happening. No logo, no title, no "in 1850".
- **Middle:** show how the thing works for 14 to 20 % of the film, with one thing to follow (the penny).
- **Before the end:** something goes much too far, big and funny.
- **Last picture:** the pay-off, in the same pose and place as the first one, so that the film loops. No moral, no "follow for more".
