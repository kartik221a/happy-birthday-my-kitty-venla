# A Night for Venla

A small, cinematic, gothic birthday experience — built for one person.

Venla opens the link, steps through a moonlit gate, finds a candle-lit
birthday room, makes a wish, cuts the cake (and the night turns), wanders
the memory rooms, and ends up under the aurora with Kartik.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

Deploy on Vercel by importing this repository — no other configuration
needed.

## The experience

| Chapter | Scene | What happens |
|---|---|---|
| I | The Invitation | Moonlit gate, lanterns, a cat on the wall. Click **Step Inside** (unlocks audio). |
| II | The Birthday Room | Cake, candles, fireplace, gifts. Click the floor (or ←/→, A/D) to wander. Click things that glow. |
| III | The Wish | Click the candles → make a wish → the flames go out, smoke rises, the music shifts. |
| IV | Let the Night Begin | Cut the cake → **BOOM** — gothic track, confetti, garland lights, party hat. The far door appears. |
| V | The Memory Rooms | A corridor with three doors — Gallery, Library, Keepsake Room. |
| VI | Under the Aurora | A lake, the northern lights, two characters sitting close together. |

## Adding personal content

Everything personal lives in **`src/content/content.ts`** — edit that file,
nothing else.

- **Photographs** — drop images into `public/photos/`, then set each
  memory item's `src` (e.g. `"/photos/gallery-01.jpg"`). Until a file
  exists, an illustrated placeholder is shown instead.
- **Messages** — the letter in the library, the hidden book, the gift box
  and the final card are plain text fields in the same file.
- **Music** — drop MP3s into `public/audio/` using the exact filenames in
  `tracks` (`01-intro.mp3`, `02-birthday-room.mp3`,
  `03-after-the-wish.mp3`, `04-let-the-night-begin.mp3`,
  `05-memory-rooms.mp3`, `06-under-the-aurora.mp3`). Until then a soft
  generative score composed in the browser stands in. Preloading,
  crossfading and the BOOM transition all work with both.
- **Characters** — illustrated placeholder designs live in
  `src/art/characters.ts`; swap the SVG strings for reference-based art any
  time, the layer system stays the same.

> If this repository stays public, keep private photos out of it — add them
> only to the deployed instance, or make the repo private.

## Tech

Next.js 16 · React 19 · TypeScript · Three.js + React Three Fiber + Drei ·
React Three Postprocessing · GSAP · Framer Motion · Howler.js + Web Audio ·
Zustand · Tailwind CSS · custom GLSL · Lucide icons.

All artwork and textures are generated procedurally at runtime (canvas +
SVG + shaders) — no binary assets are required to run the experience.

## Structure

```
src/
  app/            layout, page, global styles
  content/        ← all personal content (photos, messages, music slots)
  art/            palette, character SVGs, procedural props
  lib/            store (Zustand), event bus, svg→texture helpers
    audio/        Howler manager + generative Web Audio engine
  world/          Canvas root, camera rig, scenes, effects
  ui/             interface layer (intro, chapters, prompts, modal…)
```
