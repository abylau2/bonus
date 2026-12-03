// Scales, instruments, presets and the share-link format.
export const SCALES = {
  'Pentatonic': [0, 2, 4, 7, 9],
  'Minor pentatonic': [0, 3, 5, 7, 10],
  'Dorian': [0, 2, 3, 5, 7, 9, 10],
  'Hirajoshi': [0, 2, 3, 7, 8],
  'Whole tone': [0, 2, 4, 6, 8, 10],
  'Lydian dream': [0, 2, 4, 6, 7, 9, 11]
};
export const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const INSTRUMENTS = [
  { id: 'pluck', label: 'Pluck', color: '#5ef2d6' },
  { id: 'bell', label: 'Bell', color: '#ffd36e' },
  { id: 'pad', label: 'Nebula pad', color: '#b18cff' },
  { id: 'bass', label: 'Deep bass', color: '#ff6f91' },
  { id: 'drum', label: 'Comet drum', color: '#7ec8ff' }
];
export const RINGS = 8;
/** Orbit period in beats for each ring, inner rings are faster (Kepler, but musical). */
export const PERIODS = [1, 1.5, 2, 3, 4, 6, 8, 12];

/** Inner rings sing higher. */
export function ringFreq(ring, scaleName, key) {
  const scale = SCALES[scaleName];
  const step = RINGS - 1 - ring;
  const semis = scale[step % scale.length] + 12 * Math.floor(step / scale.length);
  return 130.81 * Math.pow(2, (KEYS.indexOf(key) + semis) / 12);
}

let seq = 0;
export const planet = (ring, phase, type) => ({ id: ++seq, ring, phase: ((phase % 1) + 1) % 1, type });

export const PRESETS = {
  'Lullaby': { tempo: 84, scale: 'Pentatonic', key: 'D', planets: [[0, 0, 'bell'], [2, 0.25, 'pluck'], [3, 0.5, 'pluck'], [5, 0, 'pad'], [7, 0.1, 'bass'], [1, 0.5, 'bell']] },
  'Polyrhythm 3:4:6': { tempo: 112, scale: 'Minor pentatonic', key: 'A', planets: [[1, 0, 'drum'], [3, 0, 'pluck'], [4, 0.5, 'pluck'], [5, 0.25, 'bell'], [6, 0, 'bass'], [2, 0.5, 'drum'], [0, 0.25, 'drum']] },
  'Kyoto rain': { tempo: 96, scale: 'Hirajoshi', key: 'E', planets: [[0, 0.1, 'pluck'], [1, 0.6, 'pluck'], [2, 0.3, 'bell'], [4, 0.8, 'pad'], [6, 0.2, 'bass'], [3, 0.45, 'bell'], [5, 0.7, 'pluck']] },
  'Nebula drift': { tempo: 70, scale: 'Lydian dream', key: 'F', planets: [[7, 0, 'pad'], [6, 0.5, 'pad'], [4, 0.2, 'bell'], [2, 0.7, 'bell'], [5, 0.9, 'bass'], [1, 0.35, 'pluck']] }
};
export const fromPreset = (p) => p.planets.map(([r, ph, t]) => planet(r, ph, t));

export function randomSystem() {
  const n = 5 + Math.floor(Math.random() * 6);
  return Array.from({ length: n }, () => planet(Math.floor(Math.random() * RINGS), Math.round(Math.random() * 8) / 8, INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)].id));
}

/** Compact, shareable state in the URL hash. */
export function encode({ tempo, scale, key, planets }) {
  const p = planets.map((x) => `${x.ring}${'pbndx'['pluck bell pad bass drum'.split(' ').indexOf(x.type)]}${Math.round(x.phase * 99).toString().padStart(2, '0')}`).join('');
  return `#t=${tempo}&s=${encodeURIComponent(scale)}&k=${encodeURIComponent(key)}&p=${p}`;
}
export function decode(hash) {
  try {
    const q = new URLSearchParams(hash.replace(/^#/, ''));
    if (!q.get('p')) return null;
    const types = { p: 'pluck', b: 'bell', n: 'pad', d: 'bass', x: 'drum' };
    const planets = (q.get('p').match(/\d[pbndx]\d\d/g) || []).map((m) => planet(+m[0], +m.slice(2) / 99, types[m[1]]));
    return { tempo: Math.min(160, Math.max(50, +q.get('t') || 96)), scale: SCALES[q.get('s')] ? q.get('s') : 'Pentatonic', key: KEYS.includes(q.get('k')) ? q.get('k') : 'C', planets };
  } catch { return null; }
}
