// Scaled dot-product self-attention, computed for real on a small simulated model.
//
// Q = X·Wq, K = X·Wk, V = X·Wv, scores = α·Q·Kᵀ/√d_head + patternBias (+ causal mask), weights = softmax(scores),
// output = weights · V. The projection matrices are seeded random values (no training), so on their own
// they produce noisy patterns. Trained heads specialise (previous-token heads, coreference heads, …),
// so each simulated head also adds a transparent "pattern bias" that imitates one well-known
// specialisation. The UI always labels these results as simulated.

import { hashString, randomMatrix, matMul, dot, softmax } from './math.js';
import { categoryOf } from './embedding.js';

export const HEAD_PATTERNS = ['coreference', 'previous', 'first', 'local', 'self', 'content', 'longRange', 'diffuse'];

export const HEAD_COLORS = ['#8b5cf6', '#3b82f6', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#f97316', '#6366f1'];

const PRONOUNS = new Set(['it', 'he', 'she', 'they', 'him', 'her', 'them', 'its', 'his', 'their', 'this', 'that']);
const REFERENT_CATEGORIES = new Set(['animal', 'person', 'tech', 'place', 'food']);
const LOW_CONTENT = new Set(['function', 'punct', 'space', 'pronoun']);

/**
 * Weight of the computed q·k/√d term. Our Q/K projections are untrained random matrices, so their dot
 * products are mostly noise; patterned heads therefore halve that term. The 'diffuse' head keeps it fully.
 */
export function qkWeight(pattern) {
  return pattern === 'diffuse' ? 1 : 0.5;
}

export function headPattern(head) {
  return HEAD_PATTERNS[head % HEAD_PATTERNS.length];
}

export function headColor(head) {
  return HEAD_COLORS[head % HEAD_COLORS.length];
}

export function headDim(dModel, numHeads) {
  return Math.max(2, Math.floor(dModel / numHeads));
}

/** Bias added to the score of query token i looking at key token j for a given head pattern. */
export function patternBias(pattern, i, j, ctx) {
  const { cats, words, sims } = ctx;
  switch (pattern) {
    case 'coreference': {
      let b = 1.8 * (sims?.[i]?.[j] ?? 0);
      // Pronouns look back at nouns they could refer to; animate nouns are the strongest candidates.
      if (PRONOUNS.has(words[i]) && j < i && REFERENT_CATEGORIES.has(cats[j])) {
        b += cats[j] === 'animal' || cats[j] === 'person' ? 4.2 : 1.6;
      }
      if (j === i) b -= 0.8;
      if (LOW_CONTENT.has(cats[j])) b -= 0.6;
      return b;
    }
    case 'previous':
      return j === i - 1 || (i === 0 && j === 0) ? 4 : j === i ? 0.6 : 0;
    case 'first':
      return j === 0 ? 3.5 : 0.2;
    case 'local':
      return -0.9 * Math.abs(i - j);
    case 'self':
      return j === i ? 4 : 0;
    case 'content':
      return LOW_CONTENT.has(cats[j]) ? -1.2 : cats[j] ? 2.2 : 1.4;
    case 'longRange':
      return 0.6 * Math.abs(i - j) - (j === i ? 1 : 0);
    default:
      return 0;
  }
}

/** Shared per-sentence context for pattern biases. */
export function attentionContext(tokens, tokenEmbeddings) {
  const words = tokens.map((t) => t.text.trim().toLowerCase());
  const cats = tokens.map((t) => categoryOf(t.text));
  const norms = tokenEmbeddings.map((v) => Math.sqrt(dot(v, v)) || 1);
  const sims = tokenEmbeddings.map((a, i) => tokenEmbeddings.map((b, j) => dot(a, b) / (norms[i] * norms[j])));
  return { words, cats, sims };
}

export function headWeights(layer, head, dModel, dHead) {
  const seed = hashString(`L${layer}H${head}D${dModel}`);
  const scale = 1 / Math.sqrt(dModel);
  return {
    Wq: randomMatrix(dModel, dHead, seed ^ 0x51, scale),
    Wk: randomMatrix(dModel, dHead, seed ^ 0x4b, scale),
    Wv: randomMatrix(dModel, dHead, seed ^ 0x56, scale),
  };
}

/**
 * One attention head.
 * @param {number[][]} X  n × dModel input rows
 * @returns Q, K, V (n × dHead), rawScores (QKᵀ/√d), bias, scores (masked), weights (rows sum to 1), output.
 */
export function attentionHead(X, { layer, head, numHeads, dModel, causal, ctx, biasScale = 1 }) {
  const dHead = headDim(dModel, numHeads);
  const { Wq, Wk, Wv } = headWeights(layer, head, dModel, dHead);
  const Q = matMul(X, Wq);
  const K = matMul(X, Wk);
  const V = matMul(X, Wv);
  const pattern = headPattern(head);
  const n = X.length;
  const sqrtD = Math.sqrt(dHead);
  const alpha = qkWeight(pattern);

  const rawScores = [];
  const bias = [];
  const scores = [];
  const weights = [];
  for (let i = 0; i < n; i++) {
    const rawRow = new Array(n);
    const biasRow = new Array(n);
    const scoreRow = new Array(n);
    for (let j = 0; j < n; j++) {
      rawRow[j] = dot(Q[i], K[j]) / sqrtD;
      biasRow[j] = patternBias(pattern, i, j, ctx) * biasScale;
      scoreRow[j] = causal && j > i ? -Infinity : alpha * rawRow[j] + biasRow[j];
    }
    rawScores.push(rawRow);
    bias.push(biasRow);
    scores.push(scoreRow);
    weights.push(softmax(scoreRow));
  }
  const output = matMul(weights, V);
  return { head, pattern, dHead, alpha, Q, K, V, rawScores, bias, scores, weights, output };
}

/** All heads of one layer, concatenated and projected back to dModel with Wo. */
export function multiHeadAttention(X, { layer, numHeads, dModel, causal, ctx, biasScale }) {
  const heads = [];
  for (let h = 0; h < numHeads; h++) {
    heads.push(attentionHead(X, { layer, head: h, numHeads, dModel, causal, ctx, biasScale }));
  }
  const dHead = heads[0]?.dHead ?? headDim(dModel, numHeads);
  const concat = X.map((_, i) => heads.flatMap((h) => h.output[i]));
  const Wo = randomMatrix(numHeads * dHead, dModel, hashString(`L${layer}Wo${dModel}x${numHeads}`), 1 / Math.sqrt(numHeads * dHead));
  const output = matMul(concat, Wo);
  return { heads, concat, output };
}

/** Mean absolute difference between two attention matrices (used by the head comparison view). */
export function attentionDifference(a, b) {
  const diff = a.map((row, i) => row.map((x, j) => Math.abs(x - (b[i]?.[j] ?? 0))));
  const cells = diff.flat();
  const mean = cells.length ? cells.reduce((s, x) => s + x, 0) / cells.length : 0;
  return { diff, mean };
}

/** Attention entropy per row – low entropy = focused head, high = spread-out head. */
export function rowEntropy(row) {
  return -row.reduce((s, p) => (p > 0 ? s + p * Math.log2(p) : s), 0);
}
