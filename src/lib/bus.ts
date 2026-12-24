type Handler = (payload?: unknown) => void;

/** Tiny event bus for cross-system effects (shake, confetti…). */
class Bus {
  private map = new Map<string, Set<Handler>>();

  on(event: string, fn: Handler): () => void {
    if (!this.map.has(event)) this.map.set(event, new Set());
    this.map.get(event)!.add(fn);
    return () => {
      this.map.get(event)?.delete(fn);
    };
  }

  emit(event: string, payload?: unknown) {
    this.map.get(event)?.forEach((fn) => {
      try {
        fn(payload);
      } catch {
        /* a failing listener must never break the experience */
      }
    });
  }
}

export const bus = new Bus();
