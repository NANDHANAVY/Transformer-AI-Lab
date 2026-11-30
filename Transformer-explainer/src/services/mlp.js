// Position-wise feed-forward network (MLP): out = W2 · act(W1 · x + b1) + b2.
// Applied independently to every token vector after attention.

import { hashString, randomMatrix, randomVector, vecMat, addVec } from './math.js';

const SQRT_2_OVER_PI = Math.sqrt(2 / Math.PI);

export const ACTIVATIONS = {
  relu: (x) => Math.max(0, x),
  // tanh approximation used by GPT-2.
  gelu: (x) => 0.5 * x * (1 + Math.tanh(SQRT_2_OVER_PI * (x + 0.044715 * x ** 3))),
  silu: (x) => x / (1 + Math.exp(-x)),
  tanh: (x) => Math.tanh(x),
};

export const ACTIVATION_NAMES = Object.keys(ACTIVATIONS);

export function activate(name, x) {
  return (ACTIVATIONS[name] ?? ACTIVATIONS.gelu)(x);
}

/** Seeded weights for one layer's MLP. */
export function mlpWeights(dModel, hidden, layer = 0) {
  const seed = hashString(`MLP-L${layer}-${dModel}x${hidden}`);
  return {
    W1: randomMatrix(dModel, hidden, seed ^ 0x11, Math.sqrt(2 / dModel)),
    b1: randomVector(hidden, seed ^ 0x22, 0.1),
    W2: randomMatrix(hidden, dModel, seed ^ 0x33, 1 / Math.sqrt(hidden)),
    b2: randomVector(dModel, seed ^ 0x44, 0.05),
  };
}

/** Forward pass for one token vector. Returns pre-activation, post-activation and output vectors. */
export function mlpForward(x, weights, activation = 'gelu') {
  const pre = addVec(vecMat(x, weights.W1), weights.b1);
  const post = pre.map((v) => activate(activation, v));
  const out = addVec(vecMat(post, weights.W2), weights.b2);
  return { pre, post, out };
}

/** Number of trainable parameters in one MLP block. */
export function mlpParamCount(dModel, hidden) {
  return dModel * hidden + hidden + hidden * dModel + dModel;
}

/** Sample points of an activation curve for charts. */
export function activationCurve(name, from = -4, to = 4, steps = 81) {
  return Array.from({ length: steps }, (_, i) => {
    const x = from + ((to - from) * i) / (steps - 1);
    return { x: Math.round(x * 100) / 100, y: activate(name, x) };
  });
}
