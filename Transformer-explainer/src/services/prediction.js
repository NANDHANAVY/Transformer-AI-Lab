// Next-token prediction.
//
// The *logits* here are simulated: a small hand-written n-gram table plus fallbacks by word category
// (a real model computes logits with its final linear layer over ~50k tokens). Everything after the
// logits is the real decoding math used by LLMs: temperature scaling, softmax, top-k and top-p
// (nucleus) filtering, renormalisation and sampling.

import { hashString, mulberry32, softmax } from './math.js';
import { wordTokenize, detectScript } from './tokenizer.js';
import { categoryOf } from './embedding.js';

const NGRAMS = {
  'how are': [[' you', 9], [' they', 5], [' we', 4], [' things', 3.5], [' your', 3]],
  'are you': [[' doing', 6], [' ready', 5], [' okay', 4.5], [' sure', 4], [' there', 3.5], [' going', 3]],
  'you ?': [[' I', 6], [' What', 4.5], [' Are', 4], [' How', 4], [' Do', 3.5]],
  hello: [[',', 8], ['!', 6], [' there', 5], [' world', 4.5], [' everyone', 4]],
  'hello ,': [[' how', 8], [' my', 5], [' I', 5], [' world', 4], [' everyone', 4]],
  'it was': [[' tired', 6], [' a', 5.5], [' the', 5], [' very', 4.5], [' not', 4], [' sleeping', 3.5], [' warm', 3]],
  'because it': [[' was', 8], [' is', 6], [' had', 4], [' felt', 3.5], [' wanted', 3]],
  'sat on': [[' the', 9], [' a', 6], [' his', 3], [' her', 3], [' my', 3]],
  'on the': [[' mat', 6], [' table', 5.5], [' floor', 5], [' bed', 4.5], [' chair', 4], [' other', 3.5]],
  'the cat': [[' sat', 7], [' was', 5.5], [' is', 5], [' jumped', 4], [' ran', 3.5], ["'s", 3]],
  'the quick': [[' brown', 9], [' and', 3], [' response', 2.5]],
  'quick brown': [[' fox', 10], [' dog', 4], [' bear', 3]],
  'brown fox': [[' jumps', 9], [' jumped', 6], [' is', 3.5], [' and', 3]],
  'the lazy': [[' dog', 9], [' cat', 5], [' fox', 3]],
  'jumps over': [[' the', 10], [' a', 5]],
  'changing the': [[' world', 9], [' way', 8], [' future', 6.5], [' game', 4], [' industry', 4]],
  'intelligence is': [[' changing', 7], [' the', 5], [' a', 5], [' transforming', 5], [' not', 3.5]],
  'learning about': [[' transformers', 7], [' AI', 6], [' machine', 5], [' the', 5], [' history', 3.5], [' science', 3.5]],
  'i love': [[' you', 8], [' to', 6], [' this', 5.5], [' learning', 5], [' my', 4.5], [' it', 4]],
  'i am': [[' a', 6], [' not', 5.5], [' going', 5], [' happy', 4.5], [' learning', 4], [' so', 4]],
  'thank you': [[' for', 8], [' so', 6], [' very', 5.5], ['!', 5], ['.', 4.5]],
  'attention is': [[' all', 9], [' the', 5], [' a', 4.5], [' what', 4]],
  'is all': [[' you', 9], [' we', 4], [' that', 3.5]],
  'all you': [[' need', 10], [' have', 4], [' can', 3.5]],
  'once upon': [[' a', 10]],
  'upon a': [[' time', 10]],
  the: [[' world', 5], [' best', 4.5], [' first', 4.5], [' same', 4], [' cat', 3.5], [' way', 3.5], [' model', 3]],
  a: [[' new', 5], [' lot', 4.5], [' great', 4], [' few', 4], [' very', 3.5], [' small', 3.5]],
  is: [[' a', 6], [' the', 5.5], [' not', 5], [' very', 4.5], [' an', 3.5]],
  to: [[' the', 6], [' be', 5.5], [' make', 4.5], [' learn', 4], [' see', 4], [' go', 3.5]],
  of: [[' the', 7], [' a', 5], [' this', 4.5], [' my', 4], [' our', 3.5]],
  and: [[' the', 6], [' I', 5], [' a', 4.5], [' it', 4], [' then', 4]],
  // Thanglish
  naan: [[' inniku', 6], [' romba', 5], [' unga', 4], [' poren', 4]],
  'ku poren': [[' da', 6], ['.', 5], [' nu', 3]],
  poren: [[' da', 6], ['.', 5.5], [' nu', 4], [' machan', 4]],
  romba: [[' nalla', 7], [' happy', 5], [' tired', 4]],
  // Kanglish
  naanu: [[' ivattu', 6], [' college', 5], [' nimge', 3]],
  hogtini: [[' guru', 6], ['.', 5.5], [' maga', 4.5]],
  tumba: [[' chennagide', 7], [' khushi', 5]],
  // Tamil, Kannada, Hindi
  'நான்': [[' தமிழ்', 6], [' இன்று', 5], [' பள்ளிக்கு', 4]],
  'கற்றுக்கொள்கிறேன்': [['.', 7], [' என்று', 4]],
  'ನಾನು': [[' ಕನ್ನಡ', 6], [' ಇಂದು', 5], [' ಶಾಲೆಗೆ', 4]],
  'ಕಲಿಯುತ್ತಿದ್ದೇನೆ': [['.', 7], [' ಎಂದು', 4]],
  'मैं': [[' हिंदी', 6], [' आज', 5], [' स्कूल', 4]],
  'हूँ': [['।', 8], [' और', 5]],
};

const CATEGORY_FALLBACK = {
  function: [[' world', 4], [' model', 3.6], [' future', 3.4], [' way', 3.4], [' people', 3.2], [' data', 3]],
  pronoun: [[' is', 4.5], [' was', 4.3], [' will', 3.8], [' can', 3.6], [' has', 3.4], [' feels', 2.8]],
  action: [[' the', 4.5], [' to', 4], [' a', 3.8], [' with', 3.4], [' on', 3.2], [' quickly', 2.6]],
  animal: [[' is', 4.2], [' was', 4], [' sat', 3.6], [' and', 3.4], ["'s", 3], [' ran', 2.8]],
  person: [[' is', 4.2], [' was', 4], [' said', 3.6], [' and', 3.4], ["'s", 3], [' went', 2.8]],
  emotion: [[' and', 4], ['.', 3.8], [' to', 3.4], [' about', 3.2], [' with', 3]],
  quality: [[' and', 3.8], [' day', 3.5], [' dog', 3.2], ['.', 3.2], [' one', 3]],
  punct: [[' The', 4.2], [' I', 4], [' It', 3.8], [' This', 3.4], [' We', 3.2]],
  tamil: [[' மற்றும்', 4], [' ஒரு', 3.6], [' இது', 3.4], ['.', 3.2]],
  kannada: [[' ಮತ್ತು', 4], [' ಒಂದು', 3.6], [' ಇದು', 3.4], ['.', 3.2]],
  devanagari: [[' और', 4], [' है', 3.8], [' के', 3.4], [' में', 3.2], ['।', 3]],
  default: [['.', 3.6], [',', 3.4], [' and', 3.2], [' is', 3], [' the', 2.8]],
};

const GENERIC_TAIL = [' the', ' and', ' a', ' to', ' of', ' is', ' in', ' it', ',', '.', ' that', ' for', ' with', ' on', ' this', ' was', ' as', ' at', ' be', ' by'];

/** Build a sorted candidate list with simulated logits for the given context text. */
export function candidateLogits(text) {
  const units = wordTokenize(text.trim()).map((u) => u.toLowerCase());
  const last = units.at(-1) ?? '';
  const key2 = units.slice(-2).join(' ');
  const rng = mulberry32(hashString(text));
  const map = new Map();
  let source = 'generic';

  const add = (list, boost = 0) => {
    for (const [token, logit] of list) {
      const noisy = logit + boost + (rng() - 0.5) * 0.4;
      if (!map.has(token) || map.get(token) < noisy) map.set(token, noisy);
    }
  };

  if (NGRAMS[key2]) {
    add(NGRAMS[key2], 1);
    source = 'ngram';
  } else if (NGRAMS[last]) {
    add(NGRAMS[last], 0.5);
    source = 'ngram';
  }

  if (last) {
    const script = detectScript(last);
    let cat = script === 'tamil' || script === 'kannada' || script === 'devanagari' ? script : categoryOf(last);
    if (cat === 'punct' && !/[.!?।]$/.test(last)) cat = 'default';
    const fallback = CATEGORY_FALLBACK[cat] ?? CATEGORY_FALLBACK.default;
    add(fallback, source === 'ngram' ? -1.5 : 0);
    if (source === 'generic' && CATEGORY_FALLBACK[cat]) source = 'category';
  } else {
    add(CATEGORY_FALLBACK.punct);
  }

  GENERIC_TAIL.forEach((token, i) => {
    if (!map.has(token)) map.set(token, 2.2 - i * 0.08 + (rng() - 0.5) * 0.3);
  });

  const candidates = [...map.entries()]
    .map(([token, logit]) => ({ token, logit }))
    .sort((a, b) => b.logit - a.logit);
  return { candidates, source };
}

/**
 * Apply temperature, top-k and top-p to logits.
 * Each returned candidate has: prob (softmax with temperature, before filtering),
 * finalProb (after filtering + renormalisation, 0 when removed), keptByK, keptByP, kept, rank.
 */
export function applySampling(candidates, { temperature = 1, topK = 10, topP = 0.9 } = {}) {
  const sorted = [...candidates].sort((a, b) => b.logit - a.logit);
  const probs = softmax(sorted.map((c) => c.logit), temperature);
  const k = Math.max(1, Math.round(topK));
  let cumulative = 0;
  const rows = sorted.map((c, rank) => {
    const keptByK = rank < k;
    // Nucleus: keep the smallest prefix whose cumulative probability reaches top-p (always ≥ 1 token).
    const keptByP = rank === 0 || cumulative < topP;
    cumulative += probs[rank];
    return { ...c, rank, prob: probs[rank], keptByK, keptByP, kept: keptByK && keptByP };
  });
  const keptMass = rows.reduce((s, r) => (r.kept ? s + r.prob : s), 0) || 1;
  return rows.map((r) => ({ ...r, finalProb: r.kept ? r.prob / keptMass : 0 }));
}

/** Full prediction for a context string. */
export function predictNext(text, options) {
  const { candidates, source } = candidateLogits(text);
  const distribution = applySampling(candidates, options);
  const kept = distribution.filter((d) => d.kept);
  const entropy = -kept.reduce((s, d) => s + d.finalProb * Math.log2(d.finalProb), 0);
  return { distribution, source, keptCount: kept.length, entropy };
}

/** Sample a token from a filtered distribution. `rng` defaults to Math.random. */
export function sampleToken(distribution, rng = Math.random) {
  const kept = distribution.filter((d) => d.kept);
  let r = rng();
  for (const d of kept) {
    r -= d.finalProb;
    if (r <= 0) return d;
  }
  return kept.at(-1) ?? distribution[0];
}

/** Greedy decoding: always the most likely token. */
export function greedyToken(distribution) {
  return distribution[0];
}
