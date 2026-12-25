"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { NightCanvas } from "./NightCanvas";
import { Medallion } from "./Medallion";
import { bus } from "@/lib/bus";
import { audio } from "@/lib/audio";
import type { TrackId } from "@/content/content";
import { nightBuild } from "@/content/content";
import {
  candles,
  candleCount,
  railLabels,
  chaos,
  experience,
  hall,
  proposal,
  finale,
} from "@/content/content";
import type { EngineHandle } from "@/world/NightEngine";

const AUDIO_SLOTS: TrackId[] = ["intro", "candles", "chaos", "hall", "question", "finale"];
const TOTAL_CHAPTERS = 6;

interface Smear {
  id: number;
  x: number;
  y: number;
}

export function Experience() {
  /* ships the build marker into the client chunk (cache-busting + diagnostics) */
  useEffect(() => {
    (window as unknown as { __nightBuild?: string }).__nightBuild = nightBuild;
  }, []);
  const engineRef = useRef<EngineHandle | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [slowLoad, setSlowLoad] = useState(false);
  const lastProgressAt = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [fading, setFading] = useState(false);
  const [muted, setMuted] = useState(false);

  /* chapter I state */
  const [litCount, setLitCount] = useState(candleCount);
  const [cutPhase, setCutPhase] = useState<"candles" | "cut" | "sliced">("candles");

  /* chapter II state */
  const [chaosStep, setChaosStep] = useState<"feed-her" | "feed-you" | "done">("feed-her");
  const [smears, setSmears] = useState<Smear[]>([]);

  /* chapter IV state */
  const [answered, setAnswered] = useState(false);
  const [noPos, setNoPos] = useState({ x: 0, y: 0 });
  const [noTaunt, setNoTaunt] = useState<string | null>(null);
  const noRunsRef = useRef(0);

  /* chapter V state */
  const [letterOpen, setLetterOpen] = useState(false);

  const transitionRef = useRef(false);
  const offRefs = useRef<Array<() => void>>([]);

  /* ---------- loading watchdog ---------- */
  useEffect(() => {
    if (engineReady || loadError) return;
    lastProgressAt.current = Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - lastProgressAt.current > 9000) setSlowLoad(true);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [engineReady, loadError]);

  const handleProgress = useCallback((p: number) => {
    lastProgressAt.current = Date.now();
    setProgress(p);
    setSlowLoad(false);
  }, []);

  const retryLoad = useCallback(() => {
    window.location.reload();
  }, []);

  /* ---------- bus wiring ---------- */
  useEffect(() => {
    const offs: Array<() => void> = [];
    offs.push(
      bus.on("candles:progress", ({ out }) => setLitCount(candleCount - out)),
      bus.on("cake:phase", ({ phase }) => setCutPhase(phase)),
      bus.on("chaos:round", ({ round }) => setChaosStep(round % 2 === 1 ? "feed-you" : "feed-her")),
      bus.on("chaos:done", () => setChaosStep("done")),
      bus.on("chaos:smear", ({ x, y }) => {
        setSmears((prev) => [...prev.slice(-3), { id: Date.now() + Math.random(), x, y }]);
      }),
    );
    offRefs.current = offs;
    return () => offs.forEach((off) => off());
  }, []);

  /* mic stop lives on a ref so goTo can call it safely */
  const stopMicRef = useRef<() => void>(() => {});

  /* ---------- chapter transitions ---------- */
  const goTo = useCallback((next: number) => {
    if (transitionRef.current) return;
    transitionRef.current = true;
    setFading(true);
    window.setTimeout(() => {
      const clamped = Math.max(0, Math.min(TOTAL_CHAPTERS - 1, next));
      /* per-chapter resets happen with the swap, inside the fade */
      if (clamped === 1) {
        setLitCount(candleCount);
        setCutPhase("candles");
      } else if (clamped === 2) {
        setChaosStep("feed-her");
        setSmears([]);
      } else if (clamped === 4) {
        setAnswered(false);
        noRunsRef.current = 0;
        setNoTaunt(null);
        setNoPos({ x: 0, y: 0 });
      } else if (clamped === 5) {
        setLetterOpen(false);
      }
      stopMicRef.current();
      setChapter(clamped);
      window.setTimeout(() => {
        setFading(false);
        transitionRef.current = false;
      }, 180);
    }, 700);
  }, []);

  const advanceRef = useRef<() => void>(() => {});
  useEffect(() => {
    advanceRef.current = () => goTo(chapter + 1);
  }, [goTo, chapter]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !engineReady) return;
    engine.onAdvance = () => advanceRef.current();
    engine.goTo(chapter);
  }, [engineReady, chapter, goTo]);

  /* audio slot */
  useEffect(() => {
    audio.setSlot(AUDIO_SLOTS[chapter]);
  }, [chapter]);

  const start = useCallback(() => {
    audio.start();
    setMuted(audio.isMuted);
    engineRef.current?.enterGate();
  }, []);

  const toggleMute = useCallback(() => {
    setMuted(audio.toggleMute());
  }, []);

  /* ---------- real blowing ---------- */
  const [micOn, setMicOn] = useState(false);
  const micCleanupRef = useRef<Array<() => void>>([]);
  const stopMic = useCallback(() => {
    micCleanupRef.current.forEach((fn) => fn());
    micCleanupRef.current = [];
    setMicOn(false);
  }, []);
  useEffect(() => {
    stopMicRef.current = stopMic;
  }, [stopMic]);

  const toggleMic = useCallback(async () => {
    if (micOn) {
      stopMic();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      let raf = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        engineRef.current?.micVolume(Math.sqrt(sum / data.length) * 3.2);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      const stop = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
      };
      micCleanupRef.current.push(stop);
      setMicOn(true);
    } catch {
      setMicOn(false);
    }
  }, [micOn, stopMic]);

  useEffect(
    () => () => {
      micCleanupRef.current.forEach((fn) => fn());
    },
    [],
  );

  /* ---------- the shy no ---------- */
  const dodgeNo = useCallback(() => {
    noRunsRef.current += 1;
    setNoTaunt(proposal.noTaunts[(noRunsRef.current - 1) % proposal.noTaunts.length]);
    setNoPos({
      x: (Math.random() - 0.5) * 46,
      y: (Math.random() - 0.5) * 30,
    });
  }, []);

  const sayYes = useCallback(() => {
    setAnswered(true);
    engineRef.current?.celebrate();
  }, []);

  const smearsKey = smears.map((s) => `${s.id}`).join(",");

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-midnight text-ivory">
      <NightCanvas
        onProgress={handleProgress}
        onEngine={(e) => {
          engineRef.current = e;
          (window as unknown as { __night?: EngineHandle }).__night = e;
          setEngineReady(true);
        }}
        onError={() => setLoadError(true)}
      />

      {/* film grain + vignette over the 3D night */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[5]">
        <div className="vignette-overlay absolute inset-0 opacity-80" />
        <div className="grain-layer absolute inset-0 opacity-25" />
      </div>

      {/* loading veil */}
      {!engineReady ? (
        <div className="nocturne-backdrop absolute inset-0 z-40 flex flex-col items-center justify-center gap-6">
          {loadError ? (
            <>
              <p className="font-whisper text-sm italic tracking-wide text-ivory/70">
                the night stumbled while gathering itself
              </p>
              <p className="font-sans max-w-xs text-center text-[11px] uppercase tracking-[0.25em] text-ivory/40">
                check your connection — then try again
              </p>
              <button
                type="button"
                onClick={retryLoad}
                className="medallion-btn rounded-full px-10 py-3.5 font-display text-sm uppercase tracking-[0.3em] text-[#2a1d06]"
              >
                Try Again
              </button>
            </>
          ) : (
            <>
              <p className="font-whisper text-sm italic tracking-wide text-ivory/60">
                {experience.loading}…
              </p>
              <div className="h-px w-56 overflow-hidden bg-ivory/10">
                <div
                  className="h-full bg-gold transition-all duration-200"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-ivory/35">
                {Math.round(progress * 100)}%
              </p>
              {slowLoad ? (
                <p className="font-whisper text-xs italic text-ivory/40">
                  still weaving — the night is worth the wait
                </p>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {/* ---------- chapter overlays ---------- */}
      {engineReady ? (
        <>
          {chapter === 0 ? (
            <ChapterCaption>
              <p className="kicker">{experience.kicker}</p>
              <h1 className="title text-glow">{experience.title}</h1>
              <p className="whisper">{experience.whisper}</p>
              <p className="micro-hint">{experience.soundHint}</p>
              <Medallion label={experience.enter} onClick={start} ariaLabel="Step inside" pulse />
            </ChapterCaption>
          ) : null}

          {chapter === 1 ? (
            <ChapterCaption>
              {cutPhase === "candles" ? (
                <>
                  <p className="kicker">{candles.kicker}</p>
                  <h1 className="title drop-dark">{candles.title}</h1>
                  <p className="whisper">{candles.subtitle}</p>
                  <div role="group" aria-label="Candle progress" className="mb-5 flex items-center justify-center gap-2">
                    {Array.from({ length: candleCount }, (_, i) => (
                      <span
                        key={i}
                        className={`candle-dot h-2 w-2 rounded-full bg-gold ${i < candleCount - litCount ? "extinguished" : ""}`}
                      />
                    ))}
                  </div>
                  <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-4">
                    <Medallion
                      label={candles.micLabel}
                      onClick={() => void toggleMic()}
                      ariaLabel="Blow for real with the microphone"
                      small
                      pulse={micOn}
                      variant="ghost"
                    />
                    <Medallion
                      label={candles.blowLabel}
                      onClick={() => engineRef.current?.blowCandles()}
                      ariaLabel="Blow all the candles out"
                    />
                  </div>
                  {micOn ? (
                    <p className="micro-hint hint-pulse">{candles.micHint}</p>
                  ) : null}
                </>
              ) : cutPhase === "cut" ? (
                <>
                  <p className="kicker">{candles.cutKicker}</p>
                  <h1 className="title drop-dark">{candles.cutTitle}</h1>
                  <p className="whisper">{candles.cutSubtitle}</p>
                  <div className="pointer-events-auto">
                    <Medallion
                      label={candles.cutLabel}
                      onClick={() => engineRef.current?.cutCake()}
                      ariaLabel="Cut the first slice"
                      pulse
                    />
                  </div>
                  <p className="micro-hint hint-pulse">{candles.cutHint}</p>
                </>
              ) : (
                <>
                  <p className="kicker">{candles.cutKicker}</p>
                  <h1 className="title drop-dark">{candles.slicedTitle}</h1>
                  <p className="whisper">{candles.slicedSubtitle}</p>
                </>
              )}
            </ChapterCaption>
          ) : null}

          {chapter === 2 ? (
            <ChapterCaption>
              <p className="kicker">{chaos.kicker}</p>
              <h1 className="title drop-dark">{chaos.title}</h1>
              <p className="whisper">
                {chaosStep === "feed-her"
                  ? chaos.feedHer
                  : chaosStep === "feed-you"
                    ? chaos.feedYou
                    : chaos.doneSubtitle}
              </p>
              {chaosStep === "done" ? (
                <div className="pointer-events-auto">
                  <Medallion
                    label={chaos.continueLabel}
                    onClick={() => goTo(3)}
                    ariaLabel="Walk it off — continue"
                    pulse
                  />
                </div>
              ) : (
                <>
                  {chaosStep === "feed-her" ? (
                    <div className="pointer-events-auto">
                      <Medallion
                        label={chaos.feedLabel}
                        onClick={() => engineRef.current?.feedHer()}
                        ariaLabel="Offer her a bite of cake"
                        pulse
                      />
                    </div>
                  ) : null}
                  <p className="micro-hint hint-pulse">
                    {chaosStep === "feed-her" ? chaos.nom : chaos.smear}
                  </p>
                </>
              )}
            </ChapterCaption>
          ) : null}

          {chapter === 3 ? (
            <ChapterCaption top>
              <p className="kicker">{hall.kicker}</p>
              <h1 className="title drop-dark">{hall.title}</h1>
              <p className="whisper">{hall.subtitle}</p>
              <p className="micro-hint hint-pulse">{hall.hint}</p>
            </ChapterCaption>
          ) : null}

          {chapter === 4 ? (
            <div className="pointer-events-none absolute inset-0 z-30 flex items-end justify-center px-6 pb-10 sm:pb-14">
              <div className="pointer-events-auto flex max-w-2xl flex-col items-center text-center">
                <p className="kicker">{proposal.kicker}</p>
                {!answered ? (
                  <>
                    <p className="font-whisper mb-5 max-w-xl text-base italic leading-relaxed text-ivory/85 drop-dark sm:text-lg">
                      {proposal.letter}
                    </p>
                    <h1 className="font-serif mb-8 text-4xl font-normal tracking-wide text-ivory text-glow sm:text-5xl">
                      {proposal.question}
                    </h1>
                    <div className="relative flex items-center gap-6">
                      <button
                        type="button"
                        onClick={sayYes}
                        className="medallion-btn rounded-full px-12 py-4 font-display text-base uppercase tracking-[0.3em] text-[#2a1d06] sm:text-lg"
                      >
                        {proposal.yes}
                      </button>
                      <button
                        type="button"
                        onClick={dodgeNo}
                        className="rounded-full border border-ivory/20 bg-midnight/40 px-5 py-2.5 font-sans text-xs lowercase tracking-[0.22em] text-ivory/55 backdrop-blur-sm transition-all duration-300 hover:border-ivory/40 hover:text-ivory/75"
                        style={{ transform: `translate(${noPos.x}px, ${noPos.y}px)` }}
                      >
                        {noTaunt ?? proposal.no}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h1 className="font-serif mb-4 text-4xl font-normal tracking-wide text-ivory text-glow sm:text-5xl">
                      {proposal.afterYes}
                    </h1>
                    <Medallion
                      label={proposal.continueLabel}
                      onClick={() => goTo(5)}
                      ariaLabel="To the epilogue"
                      pulse
                    />
                  </>
                )}
              </div>
            </div>
          ) : null}

          {chapter === 5 ? (
            <ChapterCaption>
              <p className="kicker">{finale.kicker}</p>
              <h1 className="title text-glow">{finale.title}</h1>
              <p className="whisper">{finale.dedication}</p>
              {!letterOpen ? (
                <div className="pointer-events-auto">
                  <Medallion
                    label={finale.letterButton}
                    onClick={() => setLetterOpen(true)}
                    ariaLabel="Open the letter"
                    pulse
                  />
                </div>
              ) : (
                <div className="ornate-card pointer-events-auto mt-2 w-full max-w-xl rounded-sm p-7 text-left">
                  <h2 className="font-script mb-4 text-3xl text-goldpale">{finale.letterTitle}</h2>
                  {finale.letter.split("\n\n").map((para) => (
                    <p key={para.slice(0, 18)} className="font-whisper mb-3 text-[15px] leading-relaxed text-ivory/90">
                      {para}
                    </p>
                  ))}
                  <p className="font-script mt-4 text-right text-2xl text-goldpale">{finale.signature}</p>
                  <button
                    type="button"
                    onClick={() => goTo(0)}
                    className="restart-link mt-5 block"
                  >
                    {finale.restart}
                  </button>
                </div>
              )}
            </ChapterCaption>
          ) : null}
        </>
      ) : null}

      {/* chapter rail */}
      <nav aria-label="Chapters" className="absolute left-1/2 top-5 z-40 flex -translate-x-1/2 items-center gap-3">
        {railLabels.map((label, i) => (
          <span
            key={label}
            title={label}
            aria-label={label}
            className={`rail-gem ${i === chapter ? "active" : i < chapter ? "done" : ""}`}
          />
        ))}
      </nav>

      {/* sound toggle */}
      {chapter > 0 ? (
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={muted}
          aria-label={muted ? "Unmute the night" : "Mute the night"}
          className="absolute right-5 top-5 z-40 rounded-full border border-gold/30 bg-midnight/50 p-2 text-goldpale/80 transition-colors duration-300 hover:border-gold/70 hover:text-goldpale"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            {muted ? (
              <>
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </>
            ) : (
              <>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </>
            )}
          </svg>
        </button>
      ) : null}

      {/* cream smears on the lens */}
      <div key={smearsKey} aria-hidden className="pointer-events-none fixed inset-0 z-[35]">
        {smears.map((s) => (
          <span
            key={s.id}
            className="cream-smear"
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
          />
        ))}
      </div>

      {/* the fade between chapters */}
      <div
        aria-hidden
        className={`black-fade pointer-events-none fixed inset-0 z-50 ${fading ? "opacity-100" : "opacity-0"}`}
      />
    </main>
  );
}

/* ---------------- caption shell ---------------- */

function ChapterCaption({ children, top = false }: { children: ReactNode; top?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 z-30 flex w-full flex-col items-center px-6 text-center ${
        top ? "top-24 pb-0" : "bottom-0 pb-10 sm:pb-14"
      }`}
    >
      {!top ? (
        <div aria-hidden className="caption-scrim absolute inset-x-0 bottom-0 h-80" />
      ) : null}
      <div className="fade-up relative flex max-w-2xl flex-col items-center">{children}</div>
    </div>
  );
}
