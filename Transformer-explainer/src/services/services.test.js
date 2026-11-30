import { describe, it, expect } from 'vitest';
import { softmax, layerNorm, cosineSimilarity, hashString } from './math.js';
import { tokenize, tokenStats, detectScript, VOCAB_SIZE } from './tokenizer.js';
import { positionalEncoding, embedTokens, pca2d, tokenEmbedding } from './embedding.js';
import { attentionHead, attentionContext } from './attention.js';
import { runModel, DEFAULT_SETTINGS } from './transformer.js';
import { applySampling, predictNext, sampleToken } from './prediction.js';
import { ACTIVATIONS } from './mlp.js';

const sum = (a) => a.reduce((s, x) => s + x, 0);

describe('math', () => {
  it('softmax sums to 1 and ignores masked entries', () => {
    const p = softmax([1, 2, -Infinity, 3]);
    expect(sum(p)).toBeCloseTo(1, 10);
    expect(p[2]).toBe(0);
    expect(p[3]).toBeGreaterThan(p[1]);
  });
  it('lower temperature sharpens the distribution', () => {
    const cold = softmax([1, 2, 3], 0.2);
    const hot = softmax([1, 2, 3], 2);
    expect(cold[2]).toBeGreaterThan(hot[2]);
  });
  it('layerNorm gives zero mean, unit variance', () => {
    const v = layerNorm([1, 2, 3, 4, 10]);
    expect(sum(v) / v.length).toBeCloseTo(0, 6);
    expect(sum(v.map((x) => x * x)) / v.length).toBeCloseTo(1, 3);
  });
  it('cosine similarity of a vector with itself is 1', () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1, 10);
  });
  it('hash is deterministic', () => {
    expect(hashString('cat')).toBe(hashString('cat'));
    expect(hashString('cat')).not.toBe(hashString('dog'));
  });
});

describe('tokenizer', () => {
  it('splits the example sentence into word and punctuation tokens', () => {
    const tokens = tokenize('Hello, how are you?');
    expect(tokens.map((t) => t.text)).toEqual(['Hello', ',', ' how', ' are', ' you', '?']);
    expect(tokens.every((t) => t.id >= 256 && t.id < VOCAB_SIZE)).toBe(true);
  });
  it('reconstructs the original text exactly', () => {
    const text = 'Transformers are reshaping   language understanding!\nநான் தமிழ் கற்றுக்கொள்கிறேன் 12345';
    expect(tokenize(text).map((t) => t.text).join('')).toBe(text);
  });
  it('splits long rare words into subword pieces', () => {
    const tokens = tokenize('unbelievably');
    expect(tokens.length).toBeGreaterThan(1);
    expect(tokens[1].continuation).toBe(true);
  });
  it('detects Indic scripts and splits them into grapheme chunks', () => {
    expect(detectScript('தமிழ்')).toBe('tamil');
    expect(detectScript('ಕನ್ನಡ')).toBe('kannada');
    expect(detectScript('हिन्दी')).toBe('devanagari');
    const tamil = tokenize('கற்றுக்கொள்கிறேன்');
    expect(tamil.length).toBeGreaterThan(1);
    expect(tamil.every((t) => t.script === 'tamil')).toBe(true);
  });
  it('same text gives the same IDs; leading space changes the ID', () => {
    const [a] = tokenize('cat');
    const [, b] = tokenize('a cat');
    expect(tokenize('cat')[0].id).toBe(a.id);
    expect(b.text).toBe(' cat');
    expect(b.id).not.toBe(a.id);
  });
  it('computes stats', () => {
    const text = 'Hello, how are you?';
    const s = tokenStats(text, tokenize(text));
    expect(s.characters).toBe(19);
    expect(s.words).toBe(4);
    expect(s.tokens).toBe(6);
  });
  it('handles empty input', () => {
    expect(tokenize('')).toEqual([]);
  });
});

describe('embeddings', () => {
  it('positional encoding follows the sinusoid formula', () => {
    const pe = positionalEncoding(3, 8);
    expect(pe[0]).toBeCloseTo(Math.sin(3), 10);
    expect(pe[1]).toBeCloseTo(Math.cos(3), 10);
    expect(pe[2]).toBeCloseTo(Math.sin(3 / Math.pow(10000, 2 / 8)), 10);
  });
  it('words from the same category are more similar than unrelated words', () => {
    const cat = tokenEmbedding(' cat', 32);
    const dog = tokenEmbedding(' dog', 32);
    const rice = tokenEmbedding(' because', 32);
    expect(cosineSimilarity(cat, dog)).toBeGreaterThan(cosineSimilarity(cat, rice));
  });
  it('input = token embedding + positional encoding', () => {
    const { token, position, input } = embedTokens(tokenize('the cat'), 16);
    expect(input[1][4]).toBeCloseTo(token[1][4] + position[1][4], 10);
  });
  it('pca returns one 2-D point per vector', () => {
    const pts = pca2d([[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]]);
    expect(pts).toHaveLength(4);
    expect(pts[0]).toHaveLength(2);
  });
});

describe('attention', () => {
  const tokens = tokenize('The cat sat on the mat because it was tired');
  const { token, input } = embedTokens(tokens, 16);
  const ctx = attentionContext(tokens, token);

  it('weights rows sum to 1 and respect the causal mask', () => {
    const h = attentionHead(input, { layer: 0, head: 1, numHeads: 4, dModel: 16, causal: true, ctx });
    h.weights.forEach((row, i) => {
      expect(sum(row)).toBeCloseTo(1, 8);
      row.forEach((w, j) => {
        if (j > i) expect(w).toBe(0);
      });
    });
  });
  it('previous-token head mostly attends to the previous token', () => {
    const h = attentionHead(input, { layer: 0, head: 1, numHeads: 4, dModel: 16, causal: true, ctx });
    const row = h.weights[5];
    expect(row.indexOf(Math.max(...row))).toBe(4);
  });
  it('coreference head links "it" to "cat"', () => {
    const h = attentionHead(input, { layer: 0, head: 0, numHeads: 4, dModel: 16, causal: true, ctx });
    const itIndex = tokens.findIndex((t) => t.text === ' it');
    const row = h.weights[itIndex];
    expect(row.indexOf(Math.max(...row))).toBe(1);
  });
});

describe('transformer + mlp', () => {
  it('runs a full forward pass with the configured shape', () => {
    const tokens = tokenize('Hello, how are you?');
    const m = runModel(tokens, { ...DEFAULT_SETTINGS, numLayers: 3, numHeads: 2, dModel: 32 });
    expect(m.layers).toHaveLength(3);
    expect(m.layers[0].heads).toHaveLength(2);
    expect(m.final).toHaveLength(tokens.length);
    expect(m.final[0]).toHaveLength(32);
    expect(m.final.flat().every(Number.isFinite)).toBe(true);
  });
  it('activations behave as expected', () => {
    expect(ACTIVATIONS.relu(-2)).toBe(0);
    expect(ACTIVATIONS.relu(2)).toBe(2);
    expect(ACTIVATIONS.gelu(0)).toBe(0);
    expect(ACTIVATIONS.gelu(3)).toBeCloseTo(2.996, 2);
  });
});

describe('prediction', () => {
  it('predicts "you" after "how are"', () => {
    const { distribution } = predictNext('Hello, how are', { temperature: 1, topK: 10, topP: 0.9 });
    expect(distribution[0].token).toBe(' you');
  });
  it('top-k keeps exactly k tokens and renormalises', () => {
    const { distribution } = predictNext('The cat sat on the', { temperature: 1, topK: 3, topP: 1 });
    const kept = distribution.filter((d) => d.kept);
    expect(kept).toHaveLength(3);
    expect(sum(kept.map((d) => d.finalProb))).toBeCloseTo(1, 10);
  });
  it('top-p keeps the smallest nucleus reaching p', () => {
    const cands = [{ token: 'a', logit: 3 }, { token: 'b', logit: 2 }, { token: 'c', logit: 1 }, { token: 'd', logit: 0 }];
    const rows = applySampling(cands, { temperature: 1, topK: 25, topP: 0.7 });
    const kept = rows.filter((r) => r.kept).map((r) => r.token);
    // p(a)≈0.64 < 0.7 so b is needed; a+b ≈ 0.88 ≥ 0.7 so c is dropped.
    expect(kept).toEqual(['a', 'b']);
  });
  it('higher temperature flattens the distribution', () => {
    const cold = predictNext('how are', { temperature: 0.3, topK: 25, topP: 1 }).distribution[0].prob;
    const hot = predictNext('how are', { temperature: 1.8, topK: 25, topP: 1 }).distribution[0].prob;
    expect(cold).toBeGreaterThan(hot);
  });
  it('sampling only returns kept tokens', () => {
    const { distribution } = predictNext('I love', { temperature: 1, topK: 2, topP: 1 });
    for (let i = 0; i < 20; i++) expect(sampleToken(distribution).kept).toBe(true);
  });
});
