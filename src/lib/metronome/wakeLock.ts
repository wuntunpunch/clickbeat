/** Screen wake lock while the metronome runs (prevents auto screen timeout). */
export async function requestScreenWakeLock(): Promise<WakeLockSentinel | null> {
  if (!('wakeLock' in navigator) || !navigator.wakeLock) {
    return null;
  }
  try {
    return await navigator.wakeLock.request('screen');
  } catch {
    return null;
  }
}

export async function releaseWakeLock(sentinel: WakeLockSentinel | null): Promise<void> {
  if (!sentinel || sentinel.released) {
    return;
  }
  try {
    await sentinel.release();
  } catch {
    /* already released by the browser */
  }
}
