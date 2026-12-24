# A Night for Venla

A cinematic, anime-illustrated gothic birthday experience — built for one
person, by Kartik.

Venla opens the link, steps through a moonlit gate into a candle-lit
Victorian birthday room, makes a wish and blows out the candles, cuts the
cake, and is led under the aurora — where the night ends with a question,
and one last quiet birthday moment.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

Deploy on Vercel by importing this repository — no other configuration
needed.

## The experience

| Act | Scene | What happens |
|---|---|---|
| I | The Introduction | A painted gothic gate at night. **Step Inside** unlocks the music and the world. |
| II | The Birthday Room | Illustrated Victorian room; Kartik & Venla; the cake as a small 3D jewel on the table. |
| III | The Wish | Touch each candle flame — smoke rises, the room dims, the music shifts. |
| IV | Cut the Cake | Take the knife, draw it across the cake — a slice slides free, petals fall. |
| V | Under the Aurora | The proposal, line by line, with her answer left entirely to her. |
| VI | Stay Awhile | A moonlit garden, fireflies, one last birthday card. The night stays open. |

## How it is built

- **2D-first**: the world is painted illustration + CSS + GSAP + Framer
  Motion. Full-screen compositions, parallax, film grain, letterbox.
- **Selective 3D**: only the cake (React Three Fiber) — candles you can
  blow out, a slice you can cut, lit to match the room.
- **Audio**: Howler.js with per-act tracks, crossfades and preloading.
- **State**: Zustand. **Content**: everything personal in
  `src/content/content.ts`.

## Adding personal content

Everything personal lives in **`src/content/content.ts`** — edit that file,
nothing else.

- **The proposal question** — deliberately left as
  `[INSERT THE EXACT PROPOSAL QUESTION HERE]`. Write your exact words in
  `proposalQuestion` before the night.
- **Her answer** — three configurable choices (`proposalChoices`), each
  with its own gentle reply. Nothing is assumed.
- **Messages** — room lines, proposal lines and the final card are plain
  text fields in the same file.
- **Music** — replace the placeholder MP3s in `public/audio/` (see the
  README there).
- **Artwork** — replace the illustrations in `public/art/` (see the README
  there).

## Notes

- No accounts, no backend, no tracking — a standalone page.
- Sound is unlocked by the first click (the Enter button), as browsers
  require.
- Best experienced on desktop with headphones.
