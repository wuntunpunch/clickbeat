export type ClickPlayer = (time: number, accent?: boolean) => void;

export function createClickPlayer(ctx: BaseAudioContext): ClickPlayer {
  return (time: number, accent = false) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = accent ? 1200 : 880;
    osc.connect(gain);
    gain.connect(ctx.destination);

    const peak = accent ? 0.2 : 0.12;
    const t0 = time;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
    osc.start(t0);
    osc.stop(t0 + 0.05);
  };
}
