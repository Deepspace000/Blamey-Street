# Untitled Game

A browser game built with TypeScript and Vite. "Untitled Game" is a working title.

Right now it is a starting point: a square you move with the arrow keys or WASD.

## Play

- **Online:** every push to `main` is published to GitHub Pages. This needs a one-time setting: **Settings → Pages → Source → GitHub Actions**.
- **From disk:** run `npm run build`, then open `dist/index.html` in Chrome. The build is one self-contained file.

## Develop

Needs Node.js 22.12 or newer.

```sh
npm install      # once, to download the tools
npm run dev      # live-reloading dev server at http://localhost:5173
npm test         # run the tests
npm run build    # check types, then build dist/index.html
```

## How the code is organised

```
src/
  main.ts          connects the parts and starts the game
  engine/          reusable systems, no game rules
    loop.ts        fixed-timestep game loop
    input.ts       keyboard: held, just pressed, just released
    screen.ts      keeps the canvas sharp on any screen
  game/
    game.ts        the game: state, rules, drawing
```

- **Fixed timestep.** The game updates 60 times per second, whatever the screen's refresh rate, so it plays the same on 60 Hz and 144 Hz screens. Drawing blends between the last two updates, so motion stays smooth.
- **Game code stays away from the page.** `Game` reads input from `Keys` and draws on the canvas it is given. That keeps the rules testable without a browser (see `src/game/game.test.ts`).
