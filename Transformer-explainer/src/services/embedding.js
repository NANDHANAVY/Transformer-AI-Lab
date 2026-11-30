// Simulated token embeddings + real sinusoidal positional encoding.
//
// A trained model learns one vector per vocabulary entry. We imitate the *structure* of learned
// embeddings: words from the same semantic category share a centroid, so "cat" lands near "dog",
// and every token adds its own deterministic noise. Positional encoding uses the exact formula from
// "Attention Is All You Need" (Vaswani et al., 2017).

import { hashString, randomVector, addVec, scaleVec, dot, norm, cosineSimilarity } from './math.js';

export const SEMANTIC_CATEGORIES = {
  animal: 'cat cats dog dogs fox bird birds lion tiger horse cow mouse elephant fish monkey animal animals pet puppy kitten',
  person: 'king queen man woman boy girl prince princess person people child children friend friends mother father teacher student students family doctor',
  emotion: 'happy sad angry love tired joy fear excited calm sleepy bored glad scared proud lonely hate like',
  place: 'home school city park house mat college india chennai bangalore delhi village country world room garden office street',
  food: 'apple rice bread food coffee tea pizza mango banana milk water sugar dosa idli biryani',
  action: 'run ran sat sit jump jumps jumped eat ate go went walk learn learning sleep read write play swim fly think know see make',
  pronoun: 'i you he she it we they me him her us them my your his its our their this that',
  function: 'the a an on in of to and because is was are were be been how what why where when with for at by from as but or if so',
  tech: 'ai intelligence artificial computer data model models transformer transformers learning neural network networks machine token tokens language algorithm attention code software',
  number: 'one two three four five six seven eight nine ten first second third hundred thousand',
  color: 'red blue green brown yellow black white purple orange pink',
  quality: 'quick lazy big small good bad new old fast slow beautiful bright dark warm cold soft hard',
  time: 'today tomorrow yesterday now later morning evening night day week year time',
};

const WORD_TO_CATEGORY = (() => {
  const map = new Map();
  for (const [cat, words] of Object.entries(SEMANTIC_CATEGORIES)) {
    for (const w of words.split(/\s+/)) if (!map.has(w)) map.set(w, cat);
  }
  return map;
})();

/** Reference words shown in the embedding space for context. */
export const REFERENCE_WORDS = ['king', 'queen', 'dog', 'cat', 'happy', 'sad', 'school', 'city', 'apple', 'rice', 'run', 'learn', 'model', 'data'];

/** Semantic category of a token (normalised word) or null. */
export function categoryOf(text) {
  const w = text.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  if (!w) return /^\s*$/.test(text) ? 'space' : 'punct';
  if (/^\p{N}+$/u.test(w)) return 'number';
  return WORD_TO_CATEGORY.get(w) ?? null;
}

const centroidCache = new Map();
function centroid(category, dim) {
  const key = `${category}:${dim}`;
  if (!centroidCache.has(key)) centroidCache.set(key, randomVector(dim, hashString(`cat:${category}`) ^ dim, 1));
  return centroidCache.get(key);
}

/**
 * Embedding for a token text. Leading spaces are ignored for the semantic part, so " cat" and "cat"
 * end up close to each other but not identical.
 */
export function tokenEmbedding(text, dim) {
  const noise = randomVector(dim, hashString(`tok:${text}`) ^ (dim * 7919), 1);
  const cat = categoryOf(text);
  if (!cat) return scaleVec(noise, 0.9);
  const c = centroid(cat, dim);
  return addVec(scaleVec(c, 0.8), scaleVec(noise, 0.35));
}

/** Sinusoidal positional encoding: PE(pos,2i)=sin(pos/10000^(2i/d)), PE(pos,2i+1)=cos(...). */
export function positionalEncoding(pos, dim) {
  const pe = new Array(dim);
  for (let i = 0; i < dim; i++) {
    const pair = Math.floor(i / 2);
    const angle = pos / Math.pow(10000, (2 * pair) / dim);
    pe[i] = i % 2 === 0 ? Math.sin(angle) : Math.cos(angle);
  }
  return pe;
}

export function positionalMatrix(length, dim) {
  return Array.from({ length }, (_, pos) => positionalEncoding(pos, dim));
}

/** Token embeddings, positional encodings and their sum (the transformer's actual input). */
export function embedTokens(tokens, dim) {
  const token = tokens.map((t) => tokenEmbedding(t.text, dim));
  const position = positionalMatrix(tokens.length, dim);
  const input = token.map((v, i) => addVec(v, position[i]));
  return { token, position, input };
}

/** Cosine similarity of `vectors[index]` against every vector. */
export function similarities(vectors, index) {
  const target = vectors[index];
  if (!target) return [];
  return vectors.map((v) => cosineSimilarity(target, v));
}

/**
 * Project vectors to 2-D with PCA (power iteration + deflation). Deterministic and fast for
 * the small sets we visualise. Returns [[x, y], ...].
 */
export function pca2d(vectors) {
  const n = vectors.length;
  if (n === 0) return [];
  const dim = vectors[0].length;
  const mean = new Array(dim).fill(0);
  for (const v of vectors) for (let i = 0; i < dim; i++) mean[i] += v[i] / n;
  const centered = vectors.map((v) => v.map((x, i) => x - mean[i]));
  if (n === 1) return [[0, 0]];

  // Covariance matrix (dim × dim).
  const cov = Array.from({ length: dim }, () => new Array(dim).fill(0));
  for (const v of centered) {
    for (let i = 0; i < dim; i++) {
      for (let j = i; j < dim; j++) cov[i][j] += (v[i] * v[j]) / (n - 1);
    }
  }
  for (let i = 0; i < dim; i++) for (let j = 0; j < i; j++) cov[i][j] = cov[j][i];

  const components = [];
  for (let k = 0; k < 2; k++) {
    let vec = randomVector(dim, 1234 + k, 1);
    let lambda = 0;
    for (let iter = 0; iter < 60; iter++) {
      const next = cov.map((row) => dot(row, vec));
      const len = norm(next) || 1;
      lambda = len;
      vec = next.map((x) => x / len);
    }
    components.push(vec);
    // Deflate so the next component is orthogonal.
    for (let i = 0; i < dim; i++) for (let j = 0; j < dim; j++) cov[i][j] -= lambda * vec[i] * vec[j];
  }
  return centered.map((v) => [dot(v, components[0]), dot(v, components[1])]);
}
