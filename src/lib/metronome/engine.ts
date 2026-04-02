import { createClickPlayer, type ClickPlayer } from './clickSound';

const MIN_BPM = 30;
const MAX_BPM = 300;
const SCHEDULE_AHEAD_SEC = 0.25;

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
  let nextNoteTime = 0;
  let _beatIndex = 0;
  let rafId: number | null = null;

  const scheduleLoop = () => {
    if (!running) {
      return;
    }

    const t = ctx.currentTime;
    const spb = 60 / bpm;

    while (nextNoteTime < t + SCHEDULE_AHEAD_SEC) {
      playClick(nextNoteTime, false);
      hooks.onBeat?.(_beatIndex, nextNoteTime);
      nextNoteTime += spb;
      _beatIndex += 1;
    }

    rafId = requestAnimationFrame(scheduleLoop);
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
      _beatIndex = 0;
      nextNoteTime = ctx.currentTime + 0.05;
      scheduleLoop();
    },

    stop() {
      if (!running) {
        return;
      }
      running = false;
      if (rafId != null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },

    dispose() {
      this.stop();
      void ctx.close();
    },
  };
}

export { MIN_BPM, MAX_BPM };
