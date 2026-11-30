// Small, dependency-free linear-algebra helpers used by the educational model.
// Everything is deterministic so the same sentence always produces the same visuals.

/** 32-bit FNV-1a hash of a string. */
export function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Seeded PRNG (mulberry32). Returns a function producing floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal sample from a uniform PRNG (Box–Muller). */
export function gaussian(rng) {
  let u = 0;
  while (u === 0) u = rng();
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** rows × cols matrix of N(0, scale²) values from a seed. */
export function randomMatrix(rows, cols, seed, scale = 1) {
  const rng = mulberry32(seed);
  const m = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const row = new Array(cols);
    for (let c = 0; c < cols; c++) row[c] = gaussian(rng) * scale;
    m[r] = row;
  }
  return m;
}

export function randomVector(n, seed, scale = 1) {
  return randomMatrix(1, n, seed, scale)[0];
}

export function dot(a, b) {
  let s = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}

/** Vector (length n) × matrix (n × m) → vector (length m). */
export function vecMat(v, m) {
  const cols = m[0]?.length ?? 0;
  const out = new Array(cols).fill(0);
  for (let i = 0; i < v.length; i++) {
    const vi = v[i];
    const row = m[i];
    for (let j = 0; j < cols; j++) out[j] += vi * row[j];
  }
  return out;
}

/** Matrix (r × n) × matrix (n × m) → matrix (r × m). */
export function matMul(a, b) {
  return a.map((row) => vecMat(row, b));
}

export function transpose(m) {
  if (!m.length) return [];
  return m[0].map((_, c) => m.map((row) => row[c]));
}

export function addVec(a, b) {
  return a.map((x, i) => x + (b[i] ?? 0));
}

export function scaleVec(a, s) {
  return a.map((x) => x * s);
}

export function norm(a) {
  return Math.sqrt(dot(a, a));
}

export function cosineSimilarity(a, b) {
  const d = norm(a) * norm(b);
  return d === 0 ? 0 : dot(a, b) / d;
}

/**
 * Numerically stable softmax. Entries equal to -Infinity (masked) get probability 0.
 * `temperature` divides the logits before exponentiation.
 */
export function softmax(logits, temperature = 1) {
  const t = Math.max(temperature, 1e-6);
  let max = -Infinity;
  for (const x of logits) if (x > max) max = x;
  if (max === -Infinity) return logits.map(() => 0);
  const exps = logits.map((x) => (x === -Infinity ? 0 : Math.exp((x - max) / t)));
  const sum = exps.reduce((s, x) => s + x, 0);
  return exps.map((x) => x / sum);
}

/** Layer normalization without learned gain/bias (gain = 1, bias = 0). */
export function layerNorm(v, eps = 1e-5) {
  const n = v.length;
  const mean = v.reduce((s, x) => s + x, 0) / n;
  const variance = v.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
  const denom = Math.sqrt(variance + eps);
  return v.map((x) => (x - mean) / denom);
}

export function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

export function round(x, digits = 3) {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
}

/** Index of the largest value. */
export function argmax(arr) {
  let best = 0;
  for (let i = 1; i < arr.length; i++) if (arr[i] > arr[best]) best = i;
  return best;
}
