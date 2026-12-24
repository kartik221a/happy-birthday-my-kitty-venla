# Art — generated with Google Stitch, stored locally

Every image below was generated with **Google Stitch** (project: *"A Night for
Venla"*), then **downloaded into this repository**. Nothing hot-links to Google —
these files ship with the site, so they never expire and never disappear.

| File | Used by | What it shows |
|---|---|---|
| `chapter-0-gate.png` | Chapter 0 · The Gate | Wrought-iron gate ajar under a full moon, burgundy roses, candle lanterns |
| `chapter-1-parlor.jpg` | Chapter I · Nineteen Candles | Gothic parlor, dark chocolate cake topped with 19 glowing candles |
| `chapter-2-feed.jpg` | Chapter II · Sweet Chaos (left panel + hallway frame) | Kartik feeding Venla a bite of cake |
| `chapter-2-smear.jpg` | Chapter II · Sweet Chaos (right panel + hallway frame) | Venla smearing cream on Kartik's cheek |
| `chapter-3-corridor.jpg` | Chapter III · The Hall of Us (intro screen) | Moonlit palace corridor, burgundy runner, gold frames |
| `chapter-4-garden.jpg` | Chapter IV · The Question | Midnight gothic garden behind burgundy velvet curtains |
| `chapter-5-aurora.jpg` | Epilogue | Frozen Finnish lake, bench, lantern, green-violet aurora |

## Swapping in real photos

1. Drop your photo into `/public/photos/`.
2. Open `src/content/content.ts`:
   - For the two *Sweet Chaos* panels: set `chaos.panels[n].src` to your path
     (e.g. `/photos/moment-01.jpg`).
   - For the hallway frames: set a `src` on the matching entry of `hallFrames`
     (photo frames), or edit the `message` of the lettered frames.
3. Landscape ~4:3 images look best. Nothing breaks while a file is missing —
   the built-in Stitch illustration stands in.
