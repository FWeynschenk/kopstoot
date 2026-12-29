# Kopstoot

A drunken bar fight among friends, in the spirit of Chivalry and For Honor. Four trucker hats, eight fighters with a real style each, and nobody sober enough to do it properly. What you fall on counts more than who hit you, and hitting the pavement with your head can be the end of someone you like. A *kopstoot* is Dutch for a headbutt, and for a beer with a shot of jenever.

![Kopstoot](preview.jpg)

Play it at https://flwe.nl/kopstoot/. Every push to `main` publishes it (`.github/workflows/publish.yml`), without `tools/`, `README.md` and `package.json`.

For computers with a keyboard and a mouse. Static files, no build step. Run with `npm start` and open http://localhost:3016.

| Part | How it works |
| --- | --- |
| Guard | Three sides: over the top, left, right. Flick the mouse that way. Your blows start from the side you guard, a heavy blow as theirs lands is a parry. Drunk hands wander off by themselves. |
| Leaning | Everybody is an inverted pendulum. Blows, misses, dodges and drink push it over, walking after your head brings it back. The bubble level shows it. |
| Falling | Bodies are 16 points and muscles that let go. A blow to the head counts for its speed times what it lands on: a rug hardly, pavement double, a kerb or an iron post nearly triple. Above 6.2 it is fatal. |
| Friends | Someone out cold falls like a plank, and E catches the head. Someone who sees stars can be hugged instead of hit. A death ends the fight for everyone, the hat goes above the bar and a relative takes over. |
| Drink | Pints take away pain and breathlessness, and take your guard and balance with them. At 4.2‰ you go down unaided. |
| Styles | Boxing, catch wrestling, savate, sumo, judo, capoeira, Dutch kickboxing and drunken fist, each with six blows, a throw and a signature move. |
| Fights | One long night of six fights with an order at the bar in between, duels, brawls up to four a side, four hats at once, and hat thieves. |
| Online | Up to eight in a room with a code. The host's browser runs the fight, the others send buttons and get about 30 snapshots a second over WebRTC. |
| Paintings | The best moment of every fight is painted from the side and hung on the wall. |

## Files

- `src/data.js` hats, fighters, styles, blows, orders, the night (balance lives here); `src/level.js` the café and the truck stop as boxes and posts
- `src/sim.js` the fight without graphics; `src/body.js` bodies, poses and collisions; `src/ai.js` the computer, which presses the same buttons as you
- `src/gfx.js` renderer, bloom, grading, brushwork and the drunken view; `src/world.js` both places; `src/models.js` people, hats, props; `src/geo.js` shapes; `src/fx.js` glass, beer, splinters, stars
- `src/audio.js` all sound, the mumbling and the jukebox, made in code; `src/hud.js` guards and gauges; `src/icons.js` beer mats
- `src/net.js` rooms; `src/online.js` lobby, host and guest; `src/main.js` camera, keys, screens, the night, the lesson

## Tools

- `npm test` lets the computer play every pair of styles in every place and prints who wins, how it ends and how hard heads land
- `node tools/falls.mjs` drops people in every way the game knows and counts the fatal ones
- `node tools/check.mjs [name...]` walks through every screen, every kind of fight, the lesson and an online room in a headless browser. `OUT=<dir>` saves pictures
- `node tools/preview.mjs <dir>` lets the regulars fight and keeps the paintings
- `tools/look.html` stages single moments

`?local` in the address makes rooms between tabs of one browser, without a network.

Uses [three.js](https://threejs.org) and [Trystero](https://github.com/dmotz/trystero) (both MIT), and the fonts Berkshire Swash and Alegreya Sans (OFL). Licences are next to the files.
