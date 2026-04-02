const GAP_MS = 2000;
const MAX_TAPS = 8;

export type TapTempo = {
  tap: (nowMs?: number) => number | null;
  reset: () => void;
};

export function createTapTempo(options: {
  minBpm: number;
  maxBpm: number;
}): TapTempo {
  let taps: number[] = [];

  return {
    tap(nowMs = performance.now()) {
      if (taps.length && nowMs - taps[taps.length - 1]! > GAP_MS) {
        taps = [];
      }
      taps.push(nowMs);
      if (taps.length > MAX_TAPS) {
        taps.shift();
      }
      if (taps.length < 2) {
        return null;
      }

      const intervals: number[] = [];
      for (let i = 1; i < taps.length; i++) {
        intervals.push(taps[i]! - taps[i - 1]!);
      }
      intervals.sort((a, b) => a - b);
      const mid = Math.floor(intervals.length / 2);
      const median =
        intervals.length % 2 === 1
          ? intervals[mid]!
          : (intervals[mid - 1]! + intervals[mid]!) / 2;

      if (median <= 0) {
        return null;
      }

      const bpm = Math.round(60000 / median);
      return Math.max(
        options.minBpm,
        Math.min(options.maxBpm, bpm),
      );
    },

    reset() {
      taps = [];
    },
  };
}
