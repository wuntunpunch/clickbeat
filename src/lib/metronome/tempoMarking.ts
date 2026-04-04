/** Italian tempo marking for display; ranges are inclusive lower bound in BPM. */
const MARKINGS: { min: number; label: string }[] = [
  { min: 0, label: 'Grave' },
  { min: 46, label: 'Largo' },
  { min: 60, label: 'Larghetto' },
  { min: 66, label: 'Adagio' },
  { min: 76, label: 'Andante' },
  { min: 100, label: 'Moderato' },
  { min: 112, label: 'Allegretto' },
  { min: 120, label: 'Allegro' },
  { min: 156, label: 'Vivace' },
  { min: 176, label: 'Presto' },
  { min: 206, label: 'Prestissimo' },
];

export function bpmToTempoMarking(bpm: number): string {
  const x = Math.max(0, bpm);
  let label = MARKINGS[0]!.label;
  for (const row of MARKINGS) {
    if (x >= row.min) {
      label = row.label;
    }
  }
  return label;
}
