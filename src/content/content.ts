/**
 * ============================================================
 *  ALL PERSONAL CONTENT LIVES HERE — EDIT THIS FILE ONLY.
 * ============================================================
 *
 *  · The 3D night is built from CC0 models in /public/models
 *    (see models/CREDITS.md for every asset and its license).
 *  · To swap a corridor frame for a real photo: drop the file
 *    into /public/photos/ and set the `src` field below.
 *  · Music: drop MP3s into /public/audio/ with the exact
 *    filenames listed in `tracks`. Until then a quiet
 *    generative score composed in the browser stands in.
 *  · Rewrite any text below — no scene code needs to change.
 */

/** bumped with every asset/build change so Vercel can never serve stale chunks */
export const nightBuild = "v3-fastload-2";

export const experience = {
  kicker: "For Venla · January 1st",
  title: "A Night Made For You",
  whisper: "Some nights happen once. This one was built for you.",
  enter: ["Step", "Inside"] as const,
  loading: "building your night",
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
  subtitle: "Touch each flame, one by one — or blow for real.",
  micLabel: ["Blow", "For Real"] as const,
  micHint: "allow the microphone and puff at your screen",
  blowLabel: ["Blow", "Them", "Out"] as const,
  afterWish: "The room holds its breath.",
  cutKicker: "Chapter I · Cut the Cake",
  cutTitle: "The First Slice",
  cutSubtitle: "One tap on the cake — the knife knows the rest.",
  cutHint: "tap the cake to cut her first slice",
  cutLabel: ["Cut", "The Cake"] as const,
  slicedTitle: "Yours.",
  slicedSubtitle: "The first slice is always hers.",
};

export const candleCount = 19;

/* ---------------- Chapter II — Sweet Chaos ---------------- */

export const chaos = {
  kicker: "Chapter II · Sweet Chaos",
  title: "Feed Me. No — Feed YOU.",
  feedHer: "Tap her lips to offer the first bite.",
  nom: "she takes the bite",
  feedYou: "Now she's feeding you. Open up.",
  smear: "right on the lens.",
  feedLabel: ["Offer", "The Bite"] as const,
  doneTitle: "Perfectly Messy",
  doneSubtitle: "This is how it should be.",
  continueLabel: ["Walk", "It Off"] as const,
};

/* ---------------- Chapter III — The Hall of Us ---------------- */

export const hall = {
  kicker: "Chapter III · The Hall of Us",
  title: "Every Frame Is A Memory",
  subtitle: "Walk slowly. These walls remember us.",
  hint: "hold anywhere to walk · or use W / A / S / D",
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
  letterButton: ["Open", "The Letter"] as const,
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
