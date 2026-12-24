# open-world-01

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/alwi-betcoin/open-world-01/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/alwi-betcoin/open-world-01/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

## SUNGAI API — The Lantern Archipelago

An open-world night-river game for the make.fun bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

One night, five islands, six tasks. You are the lantern courier of Sungai
Api, a river archipelago that goes dark before dawn. Cross wooden bridges
on foot, sail the channels with a shifting wind, ride the salt-mine rail
cart, and wake every lighthouse before sunrise:

1. **Oil for the Lamps** — fetch the five-charge oil flask from the
   warehouse in Pelabuhan Lentera (Lantern Harbor).
2. **A Lantern for the Market** — carry a lit lantern to Merchant Bimo
   among the trading boats of Pasar Terapung (Floating Market).
3. **Open the Sluice Gate** — pull the lever in firefly-lit Hutan Bakau
   (Mangrove Forest) and open the channel.
4. **The Ferry Race** — sail round three gold buoys in order before the
   bell; running with the wind is fast, beating against it drains your
   rowing stamina.
5. **Wake the Four Lights** — spend oil to light the small lighthouse in
   each district: harbor, market, mangrove and the Tambang Garam (Salt
   Mine) with its white pans, windmill and rail cart.
6. **The Great Lighthouse** — strike the great lamp on Mercusuar Utama
   and watch dawn break over the archipelago.

A gold dashed route and a blinking marker lead you on the world and on the
minimap; the compass strip points at the active task. Twenty-four glowing
shells hide along the shores for couriers who wander. The sky, the dawn
clock and the star rating all track how the night is going. Five islanders
keep the story — talk to them with **E**.

## Controls

- **WASD / arrows** — walk, sail, or speed the rail cart
- **E** — interact, talk, board the sailboat or cart, dock, step off
- **Click** — set a route marker, or talk to a nearby islander
- **P** pause · **M** mute · **R** play again after dawn
- Sound is generated WebAudio (river, wind, lantern bells) and starts on
  your first input. No audio files, no network, no build step.

## Play

Static files only. Serve `game/` with any static server and open
`index.html` in a desktop browser:

```sh
python3 -m http.server --directory game 8080
# then open the printed local address in your browser
```

Screenshot poses used for the dossier live at `?shot=1` (harbor cover),
`?shot=2` (ferry race under sail), `?shot=3` (floating market) and
`?shot=4` (great lighthouse at dawn) — fixed mid-game moments rendered by
the same code.

## Layout

- `game/index.html` — the page; loads the ES modules under `game/src/`
- `game/src/world-data.js` — districts, bridges, docks, landmarks, people,
  shells, and the walk/sail collision geometry (pure data, no DOM)
- `game/src/state.js` — the six-quest chain, wind, stamina, race timer,
  dawn clock and win check (pure logic, simulated headlessly in tests)
- `game/src/render-world.js` — the archipelago: water, islands, bridges,
  lighthouses with beams, boats, cart, courier, gold route, drizzle
- `game/src/render-hud.js` — quest panel, minimap, compass, gauges,
  dialog, title / pause / victory screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — generated ambience (WebAudio, no audio files)
- `game/src/main.js` — boot, loop, movement, vehicles, interactions,
  screenshot poses
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (cover first)

MIT licensed. Original idea, art, and sound; no external assets.
