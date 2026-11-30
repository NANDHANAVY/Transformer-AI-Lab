// Human-readable explanations for an attention weight, used by heatmap and diagram tooltips.

const PRONOUNS = new Set(['it', 'he', 'she', 'they', 'him', 'her', 'them', 'its', 'his', 'their', 'this', 'that']);

export function relationKind({ pattern, i, j, weight, causal, fromText }) {
  if (causal && j > i) return 'masked';
  if (weight < 0.05) return 'weak';
  if (i === j) return 'self';
  if (pattern === 'previous' && j === i - 1) return 'previous';
  if (pattern === 'first' && j === 0) return 'first';
  if (pattern === 'coreference') return PRONOUNS.has(fromText.trim().toLowerCase()) ? 'coreference' : 'semantic';
  if (pattern === 'local') return 'local';
  if (pattern === 'content') return 'content';
  if (pattern === 'longRange') return 'longRange';
  return 'generic';
}

export function strengthKey(weight) {
  if (weight >= 0.4) return 'strong';
  if (weight >= 0.15) return 'moderate';
  return 'weak';
}

/** Translated sentence describing how token i attends to token j. */
export function explainRelation(t, { tokens, pattern, i, j, weight, causal }) {
  const from = tokens[i]?.text.trim() || tokens[i]?.display;
  const to = tokens[j]?.text.trim() || tokens[j]?.display;
  const kind = relationKind({ pattern, i, j, weight, causal, fromText: tokens[i]?.text ?? '' });
  return t(`attention.explain.${kind}`, { from, to, pct: (weight * 100).toFixed(1) });
}
