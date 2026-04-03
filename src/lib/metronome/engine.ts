import { createClickPlayer, type ClickPlayer } from './clickSound';

const MIN_BPM = 30;
const MAX_BPM = 300;
/** How far ahead to schedule Web Audio clicks — survives short background/timer throttling. */
const SCHEDULE_AHEAD_SEC = 25;
const TICK_MS = 100;

export type MetronomeHooks = {
  onBeat?: (beatIndex: number, when: number) => void;
};

export type MetronomeEngine = {
  getBpm: () => number;
  setBpm: (bpm: number) => void;
  isRunning: () => boolean;
  start: () => Promise<void>;
  stop: () => void;
  dispose: () => void;
};

export function createMetronome(
  hooks: MetronomeHooks = {},
): MetronomeEngine {
  const ctx = new AudioContext();
  const playClick: ClickPlayer = createClickPlayer(ctx);

  let bpm = 100;
  let running = false;
  /** Next beat time (audio clock) for scheduling oscillators. */
  let nextNoteTime = 0;
  /** Next beat boundary for firing UI hooks in real time. */
  let nextPulseAt = 0;
  let pulseBeatIndex = 0;
  let intervalId: ReturnType<typeof setInterval> | null = null;

  const tick = () => {
    if (!running) {
      return;
    }

    const t = ctx.currentTime;
    const spb = 60 / bpm;

    while (nextNoteTime < t + SCHEDULE_AHEAD_SEC) {
      playClick(nextNoteTime, false);
      nextNoteTime += spb;
    }

    while (nextPulseAt <= t) {
      hooks.onBeat?.(pulseBeatIndex, nextPulseAt);
      pulseBeatIndex += 1;
      nextPulseAt += spb;
    }
  };

  return {
    getBpm: () => bpm,

    setBpm(next: number) {
      bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(next)));
    },

    isRunning: () => running,

    async start() {
      if (running) {
        return;
      }
      await ctx.resume();
      running = true;
      const lead = 0.05;
      const t0 = ctx.currentTime + lead;
      nextNoteTime = t0;
      nextPulseAt = t0;
      pulseBeatIndex = 0;
      tick();
      intervalId = setInterval(tick, TICK_MS);
    },

    stop() {
      if (!running) {
        return;
      }
      running = false;
      if (intervalId != null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    },

    dispose() {
      this.stop();
      void ctx.close();
    },
  };
}

export { MIN_BPM, MAX_BPM };
