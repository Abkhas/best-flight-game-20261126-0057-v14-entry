# ALPINE LIFELINE — Clear Ridge

A Three.js bush-plane air ambulance in the high mountains, built for the
make.fun "Make the best flight game" bounty (best-flight-game-20261126-0057).

## The sortie

One sortie, five verbs: **climb, drop, load, land, deliver**.

1. **Climb** from the valley field to 9,500 ft — thin air, the engine loses
   power (78% at altitude), the climb ceiling is 420 FPM.
2. **Drop** the medicine at 2,753 ft into the clinic clearing (accuracy 400 m).
   The load shifts in turbulence: **CARGO SHIFT — LOAD 62% AFT · NOSE LIGHT**.
3. **Load** the patient on the clinic's short mountain strip.
4. **Land** — or divert. The live decision: **LAND CLINIC (+$480)** on the
   short crosswind strip, or **DIVERT VALLEY (+$220)** to the safe field,
   before the snow front closes the pass (**SNOW FRONT IN 04:30**).
5. **Deliver** the patient to the valley hospital. Graded landings both ends
   (**EST GRADE A 92**, glidepath 3.0°, flare 6 ft, ON RAILS x8).

Flown record: score **2,892** (1000 base + 300 climb + 400 drop + 300 patient
+ 500 clinic landing + 300 delivery + 92 grade bonus). Flight time 928 s.
Fuel 29% at the cover moment, 0% at delivery.

## Play

Keyboard + mouse. Arrows / WASD fly (pitch + bank), `+`/`-` throttle,
`1`/`2` answer the live decision. The autopilot flies the sortie until you
take the controls; terrain impact ends the flight.

## Shots

- `01-cover.jpg` — the flown moment: on final to the clinic strip, medicine
  down, snow front on the horizon.
- `02-cockpit.jpg` — cockpit view over the panel, strip ahead.
- `03-board.jpg` — flight recorder / logbook.
- `04-title.jpg` — title screen.

## Layout

- `game/index.html` — page shell + HUD styling.
- `game/src/config.js` — mission constants, world layout, scoring.
- `game/src/noise.js` — seeded value-noise / fBm for terrain.
- `game/src/world.js` — the built mountain world (terrain, river, forests,
  village, clinic, strip, snow-front wall, sky).
- `game/src/plane.js` — the built bush plane + cockpit dashboard.
- `game/src/flight.js` — the sortie: keyframed autopilot + manual model.
- `game/src/record.js` — the flown record (events, snapshots, log).
- `game/src/hud.js` — the sparse flight HUD + board / title screens.
- `game/src/input.js` — keyboard controls.
- `game/src/shots.js` — shot modes + camera director.
- `game/src/main.js` — boot, render loop, game API.
- `game/vendor/three.module.min.js` — Three.js r160 (vendored library).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `main.ts` — hand-in program (copies game/ + screenshots/, writes dossier).
- `serve.ts` — local static server (`node serve.ts` → http://localhost:8080).
