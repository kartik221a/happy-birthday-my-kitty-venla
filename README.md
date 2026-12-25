# A Night Made For You — for Venla

A candlelit, gothic little night built for one person, by Kartik.

One continuous real-time 3D night (three.js): the camera walks the same world
from the iron gate to the aurora cliff, teleported between six hand-lit sets
under black fades. Every model and texture is stored locally under `public/`
(CC0 sources, see `public/models/CREDITS.md`) — nothing hot-links, nothing expires.

## The night, chapter by chapter

1. **The Gate** — a moonlit wrought-iron gate. *Step Inside* (wax-seal medallion).
2. **Nineteen Candles** — a gothic parlor and the cake. Touch each of the 19
   flames — or blow them out for real through the microphone (medallion
   fallback) — then one tap runs the knife for the first slice.
3. **Sweet Chaos** — feed her a bite (tap), she feeds you back, cream ends up
   everywhere. *Perfectly Messy.*
4. **The Hall of Us** — WASD / hold-anywhere walk down a gothic corridor.
5. **The Question** — *"Will you be my girlfriend?"* A glowing YES, and a tiny
   shy "no" that teleports away the instant it is reached for.
6. **Epilogue** — aurora over a frozen lake, snowfall, the letter.

## Loading speed

The whole 3D payload is compressed for fast first paint: geometry uses
**Meshopt**, textures are **WebP**, the environment is a 1k HDRI, and the
loader fetches in 6 parallel lanes with byte-accurate progress, per-item
timeouts and graceful fallbacks — a slow network shows a live progress bar
(and a "still weaving" hint) instead of a stuck veil, and if a critical asset
truly fails you get a retry card, never a silent hang. Optional assets
degrade to placeholders so the night always starts.

`?speed=2` … `?speed=8` doubles the night's pace (also relaxes the per-frame
dt cap) — handy on very slow devices and for automated walkthroughs.

## Personalizing

Everything personal lives in **`src/content/content.ts`** (texts, photo
sources, proposal question). Art swaps and photo swaps are documented in
[`public/art/README.md`](public/art/README.md) and
[`public/photos/README.md`](public/photos/README.md); music slots in
[`public/audio/README.md`](public/audio/README.md) — drop in the MP3s with
those exact filenames and the generative score steps aside automatically.

## Stack & commands

- Next.js 16 + TypeScript + Tailwind CSS v4 + three.js (EffectComposer bloom);
  next/font for Playfair Display, Cormorant Garamond, Cinzel, Great Vibes, Inter.
- `npm install` / `npm run dev` / `npm run build` / `npm run lint`
- Deploys automatically from `main` via Vercel.
