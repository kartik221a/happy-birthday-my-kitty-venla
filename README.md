# A Night Made For You — for Venla

A candlelit, gothic little night built for one person, by Kartik.

The visual design and every illustration were generated with **Google Stitch**
(project: *"A Night for Venla"*) and then downloaded into `public/art/` — the
site ships its own art, it never hot-links to Google, nothing expires.

## The night, chapter by chapter

1. **The Gate** — a moonlit wrought-iron gate. *Step Inside* (wax-seal medallion).
2. **Nineteen Candles** — a gothic parlor and a dark chocolate cake. Touch each
   of the 19 flames (progress dots fill in; a blow-all medallion is the
   fallback), then drag the knife across the cake for the first slice.
3. **Sweet Chaos** — two gold-framed anime panels: the gentle first bite, and
   the cream-on-your-face payback.
4. **The Hall of Us** — a 3D gothic palace walk (three.js). Hold anywhere to
   walk; framed pictures on the walls carry messages; it ends at a glowing door.
5. **The Question** — *"Will you be my girlfriend?"* in gold script. A glowing
   YES medallion, and a tiny shy "no" that teleports away the instant it is
   reached for — forever.
6. **Epilogue** — aurora over a frozen Finnish lake, real snowfall, the letter,
   and *Forever Starts Tonight*.

## Personalizing

Everything personal lives in **`src/content/content.ts`** (texts, panel/frames
sources, track list). Art swaps and photo swaps are documented in
[`public/art/README.md`](public/art/README.md) and
[`public/photos/README.md`](public/photos/README.md); music slots in
[`public/audio/README.md`](public/audio/README.md). Missing assets always fall
back gracefully — built-in art and a generative Web Audio score.

## Stack & commands

- Next.js 16 + TypeScript + Tailwind CSS v4; three.js for the hallway walk;
  next/font for Playfair Display, Cormorant Garamond, Cinzel, Great Vibes, Inter.
- `npm install` / `npm run dev` / `npm run build` / `npm run lint`
- Deploys automatically from `main` via Vercel.
