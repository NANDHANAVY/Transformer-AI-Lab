// Full forward pass of the simulated decoder-only transformer.
//   input = tokenEmbedding + positionalEncoding
//   for each layer: x = LayerNorm(x + MultiHeadAttention(x)); x = LayerNorm(x + MLP(x))
// (Post-norm, as in the original 2017 paper. GPT-2 and later use pre-norm; the idea is identical.)

import { embedTokens } from './embedding.js';
import { attentionContext, multiHeadAttention } from './attention.js';
import { mlpWeights, mlpForward, mlpParamCount } from './mlp.js';
import { addVec, layerNorm } from './math.js';

export const DEFAULT_SETTINGS = {
  dModel: 16,
  numHeads: 4,
  numLayers: 2,
  causal: true,
  mlpHidden: 32,
  activation: 'gelu',
  temperature: 1,
  topK: 10,
  topP: 0.9,
};

export const LIMITS = {
  dModel: [8, 64],
  numHeads: [1, 8],
  numLayers: [1, 6],
  mlpHidden: [4, 64],
  temperature: [0.1, 2],
  topK: [1, 25],
  topP: [0.05, 1],
  maxTokens: 40,
  maxChars: 240,
};

export const D_MODEL_OPTIONS = [8, 16, 32, 64];

export function runModel(tokens, settings = DEFAULT_SETTINGS) {
  const { dModel, numHeads, numLayers, causal, mlpHidden, activation } = { ...DEFAULT_SETTINGS, ...settings };
  const { token, position, input } = embedTokens(tokens, dModel);
  const ctx = attentionContext(tokens, token);

  const layers = [];
  let x = input;
  for (let layer = 0; layer < numLayers; layer++) {
    // Deeper layers rely a little less on the hand-made pattern and more on the computed Q·K.
    const biasScale = 1 / (1 + 0.2 * layer);
    const mha = multiHeadAttention(x, { layer, numHeads, dModel, causal, ctx, biasScale });
    const norm1 = x.map((row, i) => layerNorm(addVec(row, mha.output[i])));
    const weights = mlpWeights(dModel, mlpHidden, layer);
    const mlp = norm1.map((row) => mlpForward(row, weights, activation));
    const output = norm1.map((row, i) => layerNorm(addVec(row, mlp[i].out)));
    layers.push({ layer, input: x, heads: mha.heads, attentionOutput: mha.output, norm1, mlpWeights: weights, mlp, output });
    x = output;
  }

  const attnParams = 4 * dModel * dModel;
  return {
    tokens,
    settings: { dModel, numHeads, numLayers, causal, mlpHidden, activation },
    embeddings: token,
    positions: position,
    input,
    ctx,
    layers,
    final: x,
    paramsPerLayer: attnParams + mlpParamCount(dModel, mlpHidden),
  };
}
