/**
 * ============================================================
 *  ALL PERSONAL CONTENT LIVES HERE — EDIT THIS FILE ONLY.
 * ============================================================
 *
 *  · To replace a photo:     drop the image into /public/photos/
 *                            and set `src` to its path below.
 *  · To replace the music:   drop MP3s into /public/audio/ with the
 *                            exact filenames listed in `tracks`.
 *                            Until then, a quiet generative score
 *                            composed in the browser stands in.
 *  · To rewrite messages:    edit the text fields below — no scene
 *                            code needs to change.
 *
 *  Nothing here is uploaded anywhere; it ships with the site you host.
 */

export const experience = {
  overline: "a little world, made for one person",
  title: "A Night for Venla",
  subtitle: "a small gothic birthday tale — best wandered with sound on",
  enter: "Step Inside",
  footnote: "headphones recommended · click things that glow · take your time",
  loading: "lighting the candles",
};

export const chapters = {
  intro: "Chapter I · The Invitation",
  room: "Chapter II · The Birthday Room",
  celebration: "Chapter III · Let the Night Begin",
  memories: "Chapter IV · The Memory Rooms",
  aurora: "Chapter V · Under the Aurora",
} as const;

export const prompts = {
  roomArrive: "Wander a little. The room listens.",
  wish: "Before we cut the cake… make a wish.",
  blow: "Close your eyes. Make it a good one.",
  afterBlow: "The room holds its breath. Now — cut the cake.",
  door: "Something else is awake down the hall.",
  corridor: "Three doors, and one that waits at the end of the hall.",
  auroraHint: "The far door has noticed you.",
};

export const catToasts = [
  "The cat blinks, slowly. In cat, that is a standing ovation.",
  "The cat allows this.",
  "The cat has decided you may stay forever.",
];

/**
 * Music — placeholder slots for the real soundtrack.
 * Filenames are exact; files go into /public/audio/.
 * While a file is missing, the built-in generative score plays instead.
 */
export const tracks = {
  intro: "/audio/01-intro.mp3",
  room: "/audio/02-birthday-room.mp3",
  afterglow: "/audio/03-after-the-wish.mp3",
  gothic: "/audio/04-let-the-night-begin.mp3",
  memories: "/audio/05-memory-rooms.mp3",
  aurora: "/audio/06-under-the-aurora.mp3",
} as const;

export type TrackId = keyof typeof tracks;

/** A room of memories. Each item is one framed moment. */
export interface MemoryItem {
  id: string;
  /** built-in illustration used until a real photo is provided */
  art: "bench" | "moon" | "rose" | "city" | "dancers";
  /** optional real photo path, e.g. "/photos/memory-01.jpg" */
  src?: string;
  title: string;
  caption?: string;
  body: string;
}

export interface MemoryRoom {
  id: "gallery" | "library" | "keepsake";
  name: string;
  hint: string;
  items?: MemoryItem[];
}

export const memoryRooms: MemoryRoom[] = [
  {
    id: "gallery",
    name: "The Gallery",
    hint: "moments, framed and waiting",
    items: [
      {
        id: "g1",
        art: "bench",
        src: "/photos/gallery-01.jpg",
        title: "Where It Started",
        caption: "memory no. 1 — still in the darkroom",
        body: "Every story has a first frame. This one is still being printed, slowly, the way good things are.",
      },
      {
        id: "g2",
        art: "moon",
        src: "/photos/gallery-02.jpg",
        title: "Night Walks",
        caption: "memory no. 2 — not yet hung",
        body: "Some nights refuse to sit still for a photograph. They only agree to be remembered.",
      },
      {
        id: "g3",
        art: "rose",
        src: "/photos/gallery-03.jpg",
        title: "Small Things",
        caption: "memory no. 3 — pressed between pages",
        body: "A saved receipt. A message read forty times. The tiny things, it turns out, are the load-bearing ones.",
      },
      {
        id: "g4",
        art: "city",
        src: "/photos/gallery-04.jpg",
        title: "Somewhere, Together",
        caption: "memory no. 4 — the plaque is ready",
        body: "A place goes here. The frame already knows which city it is waiting for.",
      },
      {
        id: "g5",
        art: "dancers",
        src: "/photos/gallery-05.jpg",
        title: "The Slow Song",
        caption: "memory no. 5 — undeveloped",
        body: "This frame keeps the moment nobody else saw. It is still deciding which one to be.",
      },
    ],
  },
  {
    id: "library",
    name: "The Library",
    hint: "every conversation, shelved",
  },
  {
    id: "keepsake",
    name: "The Keepsake Room",
    hint: "small things, kept",
  },
];

/** The letter on the desk in the library. */
export const libraryLetter = {
  caption: "a letter, left open on the desk",
  title: "For Venla",
  body: `My dear Venla,

If you have found your way here, the night is going exactly as planned.

Someone built this room carefully — the shelves a little crooked on purpose, the candles trimmed so they wouldn't sputter at the good part. He tells me you read slowly, the way a room should be read, so there is no hurry. Nothing here closes at a certain hour.

Every book on these shelves is a conversation. Some are finished. Most, I suspect, are not — which is the best kind.

The desk by the window is yours. It always was.

— K.`,
};

/** The book that is wedged in the wrong way round. */
export const hiddenBook = {
  caption: "a book, wedged the wrong way round",
  title: "Found inside the cover",
  body: "In pencil, small handwriting:\n\n\u201cChapter one is your favourite song. I owe you the rest of the playlist — every track, in order, exactly as it happened.\u201d\n\nHe is a man of his word. Mostly.",
};

/** The gift box in the keepsake room. */
export const keepsakeGift = {
  caption: "a small box, not entirely surprising",
  title: "Unwrapped",
  body: "You shook it, didn't you. Everyone shakes it.\n\nInside there is nothing breakable — only the promise that the real thing arrives tonight, in person, when the music ends.",
};

export const gramophoneToast =
  "The gramophone remembers every slow song you have ever liked.";

export const finalCard = {
  kicker: "under a sky that stayed up late for you",
  title: "Happy Birthday, Venla",
  body: `Some nights are just nights.

This one was built for you — every candle, every corridor, every light in the sky. I hope tonight made you smile at least half as much as you make me smile, most days, without even trying.

Here's to more music, more quiet evenings, and more stories that are ours.`,
  signature: "made for you, with far too much love — Kartik",
};
