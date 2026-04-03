import { createClickPlayer, type ClickPlayer } from './clickSound';

const MIN_BPM = 30;
const MAX_BPM = 300;
/** How far ahead to schedule Web Audio clicks — survives short background/timer throttling. */
const SCHEDULE_AHEAD_SEC = 25;
const TICK_MS = 100;

export type MetronomeEngine = {
  getBpm: () => number;
  setBpm: (bpm: number) => void;
  isRunning: () => boolean;
  start: () => Promise<void>;
  stop: () => void;
  dispose: () => void;
};

export function createMetronome(): MetronomeEngine {
  let ctx: AudioContext | null = null;
  let playClick: ClickPlayer | null = null;

  let bpm = 100;
  let running = false;
  /** Next beat time (audio clock) for scheduling oscillators. */
  let nextNoteTime = 0;
  let intervalId: ReturnType<typeof setInterval> | null = null;

  const tick = () => {
    if (!running || ctx == null || playClick == null) {
      return;
    }

    const t = ctx.currentTime;
    const spb = 60 / bpm;

    while (nextNoteTime < t + SCHEDULE_AHEAD_SEC) {
      playClick(nextNoteTime, false);
      nextNoteTime += spb;
    }
  };

  /** Drop queued audio and realign clicks to the new BPM (same instant). */
  const realignAfterTempoChange = () => {
    if (!running || ctx == null) {
      return;
    }
    if (ctx.state !== 'closed') {
      void ctx.close();
    }
    ctx = new AudioContext();
    playClick = createClickPlayer(ctx);
    void ctx.resume();
    const lead = 0.05;
    const t0 = ctx.currentTime + lead;
    nextNoteTime = t0;
    tick();
  };

  return {
    getBpm: () => bpm,

    setBpm(next: number) {
      const nextClamped = Math.max(
        MIN_BPM,
        Math.min(MAX_BPM, Math.round(next)),
      );
      const changed = nextClamped !== bpm;
      bpm = nextClamped;
      if (!changed || !running) {
        return;
      }
      realignAfterTempoChange();
    },

    isRunning: () => running,

    async start() {
      if (running) {
        return;
      }
      if (ctx != null && ctx.state !== 'closed') {
        void ctx.close();
      }
      ctx = new AudioContext();
      playClick = createClickPlayer(ctx);
      await ctx.resume();
      running = true;
      const lead = 0.05;
      const t0 = ctx.currentTime + lead;
      nextNoteTime = t0;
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
      if (ctx != null && ctx.state !== 'closed') {
        void ctx.close();
      }
      ctx = null;
      playClick = null;
    },

    dispose() {
      this.stop();
      if (ctx != null && ctx.state !== 'closed') {
        void ctx.close();
      }
      ctx = null;
      playClick = null;
    },
  };
}

export { MIN_BPM, MAX_BPM };
