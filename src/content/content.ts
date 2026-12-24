/**
 * ============================================================
 *  ALL PERSONAL CONTENT LIVES HERE — EDIT THIS FILE ONLY.
 * ============================================================
 *
 *  · Messages / proposal / music — every word below is yours to change.
 *  · Music: drop your MP3s into /public/audio/ using the exact
 *    filenames in `tracks`. Until then, quiet generated placeholders
 *    (clearly marked as such) keep the experience working.
 *  · The proposal question below is intentionally left as a
 *    placeholder — write your own words before the night.
 *
 *  Nothing here is uploaded anywhere; it ships with the site you host.
 */

export const experience = {
  overline: "a little world, made for you",
  title: "A Night for Venla",
  intro1: "Happy Birthday, my kitty.",
  enter: "Step Inside",
  loading: "lighting the candles",
};

/** Chapter labels shown briefly as each act begins. */
export const chapters = {
  room: "Chapter I · The Birthday Room",
  wish: "Chapter II · The Wish",
  cake: "Chapter III · Cut the Cake",
  proposal: "Chapter IV · Under the Aurora",
  finale: "Chapter V · Stay a While",
} as const;

/** Lines shown inside the birthday room. */
export const roomLines = {
  arrive: "The candles are lit. The room has been waiting for you.",
  wishPrompt: "Before anything else, make a wish.",
  wishHint: "Close your eyes, make a wish, and blow out the candles.",
  blowing: "…make it a good one.",
  afterWish: "The room holds its breath. The night feels closer now.",
  cakePrompt: "Now, let's cut the cake.",
  cakeHint: "Take the knife and draw it slowly across the cake.",
  afterCut: "Sweetness, shared — and the night is only beginning.",
  cat: "The black cat blinks, slowly. In cat, that is a standing ovation.",
};

/**
 * The proposal — the emotional heart of the night.
 * Lines advance on their own; a click skips ahead politely.
 */
export const proposalLines = [
  "There's something I've been wanting to ask you…",
  "Meeting you has made my days a little more special.",
  "And I wanted to make today a little more special for you too.",
];

/**
 * ⚠️ THE PROPOSAL QUESTION — REPLACE THIS BEFORE THE NIGHT. ⚠️
 *
 * This is deliberately NOT invented for you. Put your exact words here,
 * between the quotes below. Everything else in the experience leads to
 * this line.
 */
export const proposalQuestion = "[INSERT THE EXACT PROPOSAL QUESTION HERE]";

/**
 * Her answer is entirely hers. Nothing is assumed here — every choice
 * leads somewhere gentle. Edit the labels and replies to your own voice.
 */
export const proposalChoices = [
  {
    id: "yes",
    label: "Yes",
    reply:
      "Then the night did exactly what it was made for. Happy Birthday, Venla — and thank you.",
  },
  {
    id: "thinking",
    label: "Let me sit with it",
    reply:
      "Of course. There is no clock in this room. Take all the time you need — the stars will wait with you.",
  },
  {
    id: "no",
    label: "No",
    reply:
      "Then let tonight simply be your birthday — warm, unhurried, and entirely yours. That alone would have been enough.",
  },
] as const;

export type ProposalChoiceId = (typeof proposalChoices)[number]["id"];

/** The final quiet moment. */
export const finaleCard = {
  kicker: "under a sky that stayed up late for you",
  title: "Happy Birthday, Venla",
  body: `Some nights are just nights.

This one was built for you — every candle, every note, every light in the sky. I hope tonight made you smile at least half as much as you make me smile, most days, without even trying.

The garden stays open as long as you like. The music will keep playing softly. There is nowhere else this page needs you to go.`,
  signature: "made for you, with far too much love — Kartik",
};

/**
 * Music — placeholder slots for the real soundtrack.
 * Files go into /public/audio/ with these exact filenames.
 * The current MP3s are quiet generated placeholders so the night
 * never plays in total silence — replace them with real music.
 */
export const tracks = {
  intro: "/audio/01-intro.mp3",
  room: "/audio/02-birthday-room.mp3",
  wish: "/audio/03-the-wish.mp3",
  cake: "/audio/04-cut-the-cake.mp3",
  proposal: "/audio/05-the-proposal.mp3",
  finale: "/audio/06-finale.mp3",
} as const;

export type TrackId = keyof typeof tracks;

/** Small sound effects. Replaceable the same way as the music. */
export const sfx = {
  blow: "/audio/sfx-blow.mp3",
  cut: "/audio/sfx-cut.mp3",
  chime: "/audio/sfx-chime.mp3",
} as const;

export type SfxId = keyof typeof sfx;
