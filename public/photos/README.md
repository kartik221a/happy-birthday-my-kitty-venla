# Photographs go here

The site currently uses the Stitch illustrations in `/public/art/`. To replace
any of them with real photos:

1. Drop the photo into this folder (`/public/photos/`).
2. Point the matching slot in `src/content/content.ts` to it:
   - `chaos.panels[n].src` — the two Sweet Chaos panels
   - `hallFrames[n].src` — the framed moments in the 3D hallway walk

Until a file is referenced, the built-in illustration is shown — nothing breaks.

Tips: landscape orientation works best (4:3 or 3:2), export at ~1600 px wide,
and keep private photos out of a public repository.
