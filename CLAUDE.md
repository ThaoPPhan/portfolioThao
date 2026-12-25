# Thao's Engineering Lab

Interactive pixel-art room portfolio. Plain HTML, CSS and JavaScript, no build step, no dependencies. Keep it that way unless Thao asks otherwise.

## Rules
- Reply to Thao in Vietnamese. Site text is in English.
- Thao draws the final art. The PNGs in `assets/` are placeholders. Do not draw, generate or repaint art unless Thao asks for it.
- Facts about projects come from Thao's CV or from Thao. Never invent results, dates, awards or links.
- Do not put Thao's phone number on the site.
- Do not push or deploy without asking first.

## How it works
- Canvas is 640x360, scaled with `image-rendering: pixelated`.
- Every object is one full-canvas 640x360 transparent PNG, once in `assets/dark/` and once in `assets/light/`, same file name. `game.js` crops them on load.
- `sprites.js`: key order is draw order, back to front. The numbers are fallback boxes, used only when the page is opened from disk.
- `data.js`: `PROJECTS`, `PAGES`, `PROFILE` hold all text. `THINGS` maps an object to what it opens (`open`) or does (`act`), and to where Thao stands (`stand`).
- Floor coordinates are `[a, b]`: `a` runs along the right wall (0-340), `b` along the left wall (0-300). Screen position is `x = 300 + a - b`, `y = 150 + (a + b) / 2 - z`.
- `game.js`: `FLOOR` lists objects Thao can walk behind, with footprints. `WALLS` lists blocked areas. `MOVES` and `EFFECTS` are the small light-mode movements. `EFFECTS` draw at fixed pixel positions, so check them when an object's art changes.
- `hero.png` is 11 frames of 64x108, feet at y = 100: 0-3 walk front, 4-7 walk back, 8 desk, 9 nap, 10 read.
- To add an object: add both PNGs, a line in `sprites.js` at the right depth, and an entry in `THINGS`. If it stands on the floor, add it to `FLOOR`.

## Check before saying it is done
- Run `python3 -m http.server 8000` and look at both light and dark mode.
- No console errors. Every entry in `THINGS` opens something and its `stand` point is reachable.
- Walking, clicking objects, the E key, Escape, and a 390 px wide phone screen still work.
- Movement stays off under `prefers-reduced-motion`.
