import { createMetronome, MAX_BPM, MIN_BPM } from './engine';
import { bpmToTempoMarking } from './tempoMarking';
import { createTapTempo } from './tapTempo';
import { releaseWakeLock, requestScreenWakeLock } from './wakeLock';

function syncBpmDisplay(
  input: HTMLInputElement,
  slider: HTMLInputElement,
  label: HTMLElement,
  value: number,
) {
  input.value = String(value);
  slider.value = String(value);
  label.textContent = String(value);
}

export function mountMetronome(root: HTMLElement) {
  const btnToggle = root.querySelector<HTMLButtonElement>('[data-action="toggle"]')!;
  const btnStartStop = root.querySelector<HTMLButtonElement>('[data-action="start-stop"]')!;
  const btnMinus5 = root.querySelector<HTMLButtonElement>('[data-action="bpm-minus-5"]')!;
  const btnMinus1 = root.querySelector<HTMLButtonElement>('[data-action="bpm-minus-1"]')!;
  const btnPlus1 = root.querySelector<HTMLButtonElement>('[data-action="bpm-plus-1"]')!;
  const btnPlus5 = root.querySelector<HTMLButtonElement>('[data-action="bpm-plus-5"]')!;
  const bpmInput = root.querySelector<HTMLInputElement>('[data-field="bpm-input"]')!;
  const bpmSlider = root.querySelector<HTMLInputElement>('[data-field="bpm-slider"]')!;
  const bpmLabel = root.querySelector<HTMLElement>('[data-field="bpm-label"]')!;
  const tapPad = root.querySelector<HTMLElement>('[data-action="tap"]')!;
  const tapHint = root.querySelector<HTMLElement>('[data-field="tap-hint"]')!;
  const tempoMarkingEl = root.querySelector<HTMLElement>('[data-field="tempo-marking"]')!;
  const startStopLabel = root.querySelector<HTMLElement>('[data-field="start-stop-label"]')!;

  const tap = createTapTempo({ minBpm: MIN_BPM, maxBpm: MAX_BPM });

  const engine = createMetronome();

  let bpm = engine.getBpm();
  syncBpmDisplay(bpmInput, bpmSlider, bpmLabel, bpm);

  const syncTempoMarking = () => {
    const marking = bpmToTempoMarking(bpm);
    tempoMarkingEl.textContent = marking;
  };

  const syncToggleAria = () => {
    const marking = bpmToTempoMarking(bpm);
    const on = root.dataset.running === 'true';
    const action = on ? 'Stop' : 'Start';
    const detail = `${marking}, ${bpm} BPM`;
    btnToggle.setAttribute('aria-label', `${action} metronome (${detail})`);
    btnStartStop.setAttribute('aria-label', `${action} metronome (${detail})`);
  };

  syncTempoMarking();
  syncToggleAria();

  const applyBpm = (next: number) => {
    engine.setBpm(next);
    bpm = engine.getBpm();
    syncBpmDisplay(bpmInput, bpmSlider, bpmLabel, bpm);
    syncTempoMarking();
    syncToggleAria();
  };

  const setRunningUi = (on: boolean) => {
    btnToggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    btnStartStop.setAttribute('aria-pressed', on ? 'true' : 'false');
    startStopLabel.textContent = on ? 'Stop' : 'Start';
    root.dataset.running = on ? 'true' : 'false';
    syncToggleAria();
  };

  let running = false;
  let wakeLock: WakeLockSentinel | null = null;

  const syncWakeLock = async () => {
    await releaseWakeLock(wakeLock);
    wakeLock = null;
    if (running && !document.hidden) {
      wakeLock = await requestScreenWakeLock();
    }
  };

  document.addEventListener('visibilitychange', () => {
    void syncWakeLock();
  });

  const toggle = async () => {
    if (running) {
      engine.stop();
      running = false;
      await releaseWakeLock(wakeLock);
      wakeLock = null;
      setRunningUi(false);
      return;
    }
    await engine.start();
    running = true;
    setRunningUi(true);
    wakeLock = await requestScreenWakeLock();
  };

  const onToggleClick = () => {
    void toggle();
  };

  btnToggle.addEventListener('click', onToggleClick);
  btnStartStop.addEventListener('click', onToggleClick);

  bpmSlider.addEventListener('input', () => {
    applyBpm(Number(bpmSlider.value));
  });

  bpmInput.addEventListener('change', () => {
    applyBpm(Number(bpmInput.value));
  });

  btnMinus5.addEventListener('click', () => {
    applyBpm(bpm - 5);
  });

  btnMinus1.addEventListener('click', () => {
    applyBpm(bpm - 1);
  });

  btnPlus1.addEventListener('click', () => {
    applyBpm(bpm + 1);
  });

  btnPlus5.addEventListener('click', () => {
    applyBpm(bpm + 5);
  });

  let lastTapTouch = 0;
  tapPad.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      const now = performance.now();
      if (now - lastTapTouch < 80) {
        return;
      }
      lastTapTouch = now;
    }
    const est = tap.tap();
    if (est != null) {
      applyBpm(est);
      tapHint.textContent = 'Keep tapping to refine';
    } else {
      tapHint.textContent = 'Tap again—need a few beats';
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space') {
      return;
    }
    const target = e.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    ) {
      return;
    }
    if (document.activeElement === btnToggle || document.activeElement === btnStartStop) {
      return;
    }
    e.preventDefault();
    void toggle();
  });
}
