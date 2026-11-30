import { useMemo } from 'react';
import { useTransformer } from './useTransformer.js';

/**
 * Attention data for one head of one layer (defaults to the user's current selection), plus the
 * selected token's row: its query, keys, scores, weights and weighted value output.
 */
export function useAttention({ layer, head } = {}) {
  const { model, selectedLayer, selectedHead, selectedToken, tokens } = useTransformer();
  const l = Math.min(layer ?? selectedLayer, model.layers.length - 1);
  const h = head ?? selectedHead;

  return useMemo(() => {
    const layerData = model.layers[l];
    const headData = layerData?.heads[Math.min(h, layerData.heads.length - 1)];
    if (!headData || !tokens.length) return { layer: l, head: h, headData: null, row: null };
    const i = selectedToken;
    const row = {
      index: i,
      query: headData.Q[i],
      keys: headData.K,
      values: headData.V,
      raw: headData.rawScores[i],
      bias: headData.bias[i],
      scores: headData.scores[i],
      weights: headData.weights[i],
      output: headData.output[i],
    };
    return { layer: l, head: h, headData, row };
  }, [model, l, h, selectedToken, tokens.length]);
}
