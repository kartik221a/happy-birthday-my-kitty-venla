/**
 * ============================================================
 *  ALL PERSONAL CONTENT LIVES HERE — EDIT THIS FILE ONLY.
 * ============================================================
 *
 *  · Art lives in /public/art/ (generated with Google Stitch,
 *    downloaded locally so nothing ever expires).
 *  · To swap an illustration for a real photo: drop the file
 *    into /public/photos/ and set the `src` field below.
 *  · Music: drop MP3s into /public/audio/ with the exact
 *    filenames listed in `tracks`. Until then a quiet
 *    generative score composed in the browser stands in.
 *  · Rewrite any text below — no scene code needs to change.
 */

export const experience = {
  kicker: "For Venla · January 1st",
  title: "A Night Made For You",
  whisper: "Some nights happen once. This one was built for you.",
  enter: ["Step", "Inside"] as const,
  loading: "warming the candlelight",
  soundHint: "best with sound on",
};

export const railLabels = [
  "The Gate",
  "Nineteen Candles",
  "Sweet Chaos",
  "The Hall of Us",
  "The Question",
  "Epilogue",
] as const;

/* ---------------- Chapter I — Nineteen Candles ---------------- */

export const candles = {
  kicker: "Chapter I · Make a Wish",
  title: "Nineteen Candles",
  subtitle: "Close your eyes. Touch each flame, one by one.",
  blowLabel: ["Blow", "Them", "Out"] as const,
  afterWish: "The room holds its breath.",
  cutKicker: "Chapter I · Cut the Cake",
  cutTitle: "The First Slice",
  cutSubtitle: "Drag the knife across the cake — slowly, like it matters.",
  hintDrag: "drag across the cake",
};

/**
 * Nineteen flames, hand-placed over the cake painted in
 * chapter-1-parlor.jpg (x/y are % of the full frame).
 */
export const flamePositions: Array<{ x: number; y: number }> = [
  { x: 51.2, y: 30.8 },
  { x: 52.6, y: 30.2 },
  { x: 54.0, y: 30.6 },
  { x: 55.4, y: 30.0 },
  { x: 56.8, y: 30.6 },
  { x: 58.2, y: 30.1 },
  { x: 59.6, y: 30.7 },
  { x: 61.0, y: 30.3 },
  { x: 62.4, y: 31.0 },
  { x: 63.8, y: 31.6 },
  { x: 52.4, y: 34.2 },
  { x: 54.4, y: 33.9 },
  { x: 56.4, y: 34.4 },
  { x: 58.4, y: 34.0 },
  { x: 60.4, y: 34.5 },
  { x: 62.2, y: 34.6 },
  { x: 53.6, y: 37.6 },
  { x: 56.6, y: 38.0 },
  { x: 59.6, y: 37.7 },
];

/** Where the knife travels, as % of the full frame. */
export const cakeBand = { left: 43, width: 27, top: 40, height: 18 };

/* ---------------- Chapter II — Sweet Chaos ---------------- */

export const chaos = {
  kicker: "Chapter II · Sweet Chaos",
  title: "Feed Me. No — Feed YOU.",
  subtitle: "First bite is yours. Second one lands on your face.",
  panels: [
    {
      src: "/art/chapter-2-feed.jpg",
      alt: "Candlelit gothic room — Kartik gently feeding Venla a bite of dark chocolate cake",
      caption: "the first bite — offered gently",
    },
    {
      src: "/art/chapter-2-smear.jpg",
      alt: "Candlelit gothic room — Venla laughing while smearing cake cream on Kartik's cheek",
      caption: "the payback — deserved",
    },
  ],
  continueLabel: ["Walk", "It Off"] as const,
};

/* ---------------- Chapter III — The Hall of Us ---------------- */

export const hall = {
  kicker: "Chapter III · The Hall of Us",
  title: "Every Frame Is A Memory",
  subtitle: "Walk slowly. These walls remember us.",
  beginLabel: ["Begin", "The Walk"] as const,
  hint: "hold anywhere to walk · release to pause",
  nearEnd: "The door is listening.",
};

export interface HallFrame {
  /** image path — leave undefined for a hand-lettered message frame */
  src?: string;
  message?: string;
}

/** Framed moments along the corridor, in walking order. */
export const hallFrames: HallFrame[] = [
  { src: "/art/chapter-2-feed.jpg" },
  {
    message:
      "Every late-night call is framed here. Most of them ended with “one more minute”.",
  },
  { src: "/art/chapter-2-smear.jpg" },
  { message: "The playlist is still growing. So are we." },
  {
    message:
      "Someday: a real wall, real frames, real photos of us. Tonight this hallway rehearses it.",
  },
];

/* ---------------- Chapter IV — The Question ---------------- */

export const proposal = {
  kicker: "Chapter IV · The Question",
  letter:
    "I rehearsed this a hundred times. It still comes out simple: every good day I have lately has you in it. So I am asking, properly.",
  question: "Will you be my girlfriend?",
  yes: "Yes",
  no: "no",
  noTaunts: [
    "nope.",
    "still no.",
    "the button is shy.",
    "it knows the answer.",
    "forever dodging.",
    "just say yes, kitty.",
  ],
  afterYes: "You just made every chapter worth it.",
  continueLabel: ["To The", "Epilogue"] as const,
};

/* ---------------- Epilogue ---------------- */

export const finale = {
  kicker: "Epilogue",
  title: "Forever Starts Tonight",
  dedication: "Happy 19th, Venla. Stay by my side.",
  letterTitle: "For Venla",
  letter: `Some nights are just nights.

This one was built for you — every candle, every corridor, every flake of snow. I hope tonight made you smile at least half as much as you make me smile, most days, without even trying.

Here's to more music, more quiet evenings, and more stories that are ours.`,
  signature: "— Kartik",
  restart: "start the night again",
};

/* ---------------- Music ---------------- */

/**
 * Placeholder slots for the real soundtrack.
 * Filenames are exact; files go into /public/audio/.
 * While a file is missing, the built-in generative score plays instead.
 */
export const tracks = {
  intro: "/audio/01-intro.mp3",
  candles: "/audio/02-candles.mp3",
  chaos: "/audio/03-sweet-chaos.mp3",
  hall: "/audio/04-the-hall-of-us.mp3",
  question: "/audio/05-the-question.mp3",
  finale: "/audio/06-forever.mp3",
} as const;

export type TrackId = keyof typeof tracks;
