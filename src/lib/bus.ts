/**
 * Tiny typed event bus between the 3D world and the React overlay.
 */

export interface WorldEvents {
  /** candles: number of flames still burning */
  "candles:progress": { out: number; total: number };
  /** cake fully cut — slice delivered */
  "cake:sliced": void;
  /** cake chapter changed phase */
  "cake:phase": { phase: "cut" | "sliced" };
  /** chaos: which feeding round just completed (0 = you feed her) */
  "chaos:round": { round: number };
  /** chaos: cream hits the camera lens at screen coords (0..1) */
  "chaos:smear": { x: number; y: number };
  /** chaos: finished both rounds */
  "chaos:done": void;
  /** hall: walker reached the glowing door */
  "hall:arrived": void;
  /** balcony: YES was pressed — fireworks command */
  "question:yes": void;
  /** fireflies/perf mode changed */
  "world:ready": void;
  /** active set says the chapter is complete */
  "world:advance": void;
}

type Handler<T> = (payload: T) => void;

const map = new Map<string, Set<Handler<unknown>>>();

export const bus = {
  on<K extends keyof WorldEvents>(event: K, handler: Handler<WorldEvents[K]>): () => void {
    let set = map.get(event);
    if (!set) {
      set = new Set();
      map.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => {
      set?.delete(handler as Handler<unknown>);
    };
  },
  emit<K extends keyof WorldEvents>(event: K, ...payload: undefined extends WorldEvents[K] ? [WorldEvents[K]?] : [WorldEvents[K]]): void {
    const set = map.get(event);
    if (!set) return;
    for (const h of set) (h as Handler<WorldEvents[K]>)(payload[0] as WorldEvents[K]);
  },
  clear(): void {
    map.clear();
  },
};
