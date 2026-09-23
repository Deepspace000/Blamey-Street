# Untitled Game

A side-on infiltration game for the browser, inspired by *Impossible Mission* (Epyx, 1984). "Untitled Game" is a working title.

Break into an underground complex. Search the furniture in every room for 6 code cards, then shut down the mainframe in the control room before the 6-hour mission clock runs out. Robots guard the rooms: somersault over them, or put them to sleep with a sleep code at a security terminal. Every death costs 10 minutes.

## Play

- **Online:** every push to `main` is published to GitHub Pages. This needs a one-time setting: **Settings → Pages → Source → GitHub Actions**.
- **From disk:** run `npm run build`, then open `dist/index.html` in Chrome. The build is one self-contained file.

| Key | Action |
| --- | --- |
| Left / Right (or A / D) | Run |
| Up / Down (or W / S) | Ride lifts and elevators |
| Hold Up | Search furniture, use a terminal or the mainframe |
| Space | Somersault |
| P | Pause |
| M | Sound on or off |

A gamepad works too: d-pad or left stick to move, A to jump.

## Develop

Needs Node.js 22.12 or newer.

```sh
npm install      # once, to download the tools
npm run dev      # live-reloading dev server at http://localhost:5173
npm test         # run the tests
npm run build    # check types, then build dist/index.html
```

In the dev server, the running game is available as `game` in the browser console, for example `game.cards = 6`.

## How the code is organised

```
src/
  main.ts          starts everything
  sfx.ts           sound effects, all synthesized (no sound files)
  engine/          reusable parts with no game rules
    loop.ts        fixed-timestep game loop
    input.ts       keyboard and gamepad
    screen.ts      a 320×200 pixel screen scaled to fit the window
    pixels.ts      pixel drawing for sprites and textures
    font.ts        5×7 bitmap font
    audio.ts       Web Audio synthesizer
    rng.ts         seeded random numbers
  game/            the rules; no drawing, so they can be tested
    rooms.ts       the room maps: edit these to change the complex
    layout.ts      reads a room map
    world.ts       how rooms and elevator shafts connect
    reach.ts       proves every room can be crossed (used by the tests)
    room.ts        floors, lifts, robots and the orb inside one room
    player.ts      the agent: run, somersault, fall, ride, search
    robot.ts       patrol, zapper and hunter robots
    orb.ts         the floating orb
    elevator.ts    the elevator in each shaft
    game.ts        screens, mission clock, cards, codes, dying and winning
  render/          drawing
    agent.ts       the agent: a skeleton filled in with solid limbs
    sprites.ts     pixel art for robots, the orb and furniture
    rock.ts        generated cobblestone rock for the shafts
    drawRoom.ts, drawShaft.ts, drawScreens.ts, draw.ts
```

- **Fixed timestep.** The game updates 60 times per second whatever the screen's refresh rate, so jumps and robots behave the same on every screen.
- **Rules apart from drawing.** Everything in `game/` works without a browser, so the tests can play it directly.

## Editing rooms

Each room in `src/game/rooms.ts` is a text map of 8 lines, 40 characters wide: for each of the 4 levels (top first), one line for what stands there and one for the floor.

| Floor line | | Object line | |
| --- | --- | --- | --- |
| `=` | floor | `d c b p l` | desk, computer, bookshelf, plant, lamp |
| ` ` | gap | `a f v s` | armchair, filing cabinet, vending machine, sofa |
| `L` | where a lift starts | `t` / `m` | security terminal / mainframe |
| `:` | the rest of the lift's shaft | `R Z H` | patrol, zapper and hunter robots |
| `#` / `D` | wall / door | `O` | the floating orb |

After changing a room, run `npm test`. The tests check that every room can be crossed from each door, that the agent can never get stuck, and that every piece of furniture can be reached.
