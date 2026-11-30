import { interpolateRgb, interpolateRgbBasis } from 'd3';

const LIGHT = { bg: '#f3f0ff', mid: '#eceaf5', neg: '#0891b2', pos: '#7c3aed', ink: '#17142e', muted: '#5b5778', line: '#e3e0f0', surface: '#ffffff' };
const DARK = { bg: '#1b1933', mid: '#262343', neg: '#22d3ee', pos: '#a78bfa', ink: '#edebfa', muted: '#a6a2c6', line: '#2b2849', surface: '#141228' };

export function palette(isDark) {
  return isDark ? DARK : LIGHT;
}

/** Colour for an attention weight in [0, 1]; a gamma < 1 keeps small weights visible. */
export function heatColor(weight, isDark, color) {
  const p = palette(isDark);
  const w = Math.pow(Math.max(0, Math.min(1, weight)), 0.6);
  return interpolateRgb(p.bg, color ?? p.pos)(w);
}

/** Readable text colour on top of a heat cell. */
export function heatTextColor(weight, isDark) {
  if (isDark) return weight > 0.55 ? '#0b0a16' : '#edebfa';
  return weight > 0.45 ? '#ffffff' : '#17142e';
}

/** Diverging colour for signed values (cyan = negative, purple = positive). */
export function divergingColor(value, maxAbs, isDark) {
  const p = palette(isDark);
  const t = maxAbs ? Math.max(-1, Math.min(1, value / maxAbs)) : 0;
  return interpolateRgbBasis([p.neg, p.mid, p.pos])((t + 1) / 2);
}

export function maxAbs(values) {
  let m = 0;
  for (const v of values) if (Math.abs(v) > m) m = Math.abs(v);
  return m || 1;
}

/** Token hue → CSS colours matching the .token-chip styles. */
export function tokenColor(hue, isDark) {
  return isDark ? `hsl(${hue} 70% 65%)` : `hsl(${hue} 70% 45%)`;
}
