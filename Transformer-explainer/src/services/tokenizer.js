// Simulated subword tokenizer.
//
// Real LLMs use learned Byte-Pair-Encoding (BPE) vocabularies with ~50k–200k entries. To keep the app
// fast and offline we simulate the *behaviour* of such a tokenizer with transparent rules:
//   1. GPT-2-style pre-tokenization (words keep their leading space, punctuation and numbers split off).
//   2. Frequent English words stay whole; rarer/longer words split into prefix + stem + suffix pieces.
//   3. Tamil, Kannada and Devanagari words split into chunks of grapheme clusters, illustrating why
//      Indian-language text usually needs more tokens.
// Token IDs are deterministic hashes into a GPT-2-sized vocabulary – they are NOT real GPT-2 IDs.

import { hashString } from './math.js';

export const VOCAB_SIZE = 50257;

const COMMON_WORDS = new Set(
  `the be to of and a in that have i it for not on with he as you do at this but his by from they we say her
  she or an will my one all would there their what so up out if about who get which go me when make can like
  time no just him know take people into year your good some could them see other than then now look only come
  its over think also back after use two how our work first well way even new want because any these give day
  most us is are was were been being am has had did does said hello hi world cat cats dog dogs sat mat sit fox
  quick brown lazy jumps jump tired love learn learning model models data artificial intelligence machine
  language languages attention neural network networks token tokens word words sentence text deep ai computer
  science school home today tomorrow very much many more why where happy sad food rice water tea coffee book
  books read write city country india king queen man woman boy girl child friend friends family mother father
  sun moon tree river music movie play game games help thank thanks please yes okay great small big little old
  young long short high low right left next last best better same different important little every never
  always something nothing everyone someone here again still while should must might need feel tell call ask
  try keep start show hear run walk eat sleep went going doing made found life hand part place case week company
  system program question government number night point home water room mother area money story fact month lot
  study student students teacher class future world changing change changes way industry`
    .split(/\s+/)
    .filter(Boolean),
);

const PREFIXES = ['trans', 'inter', 'under', 'multi', 'micro', 'auto', 'anti', 'over', 'pre', 'dis', 'non', 'mis', 'sub', 're', 'un'];
const SUFFIXES = [
  'ization', 'ations', 'ation', 'tions', 'ments', 'ness', 'ment', 'tion', 'sion', 'able', 'ible', 'less',
  'ings', 'ful', 'ing', 'ers', 'est', 'ity', 'ies', 'ous', 'ive', 'ize', 'ise', 'ed', 'er', 'ly', 'al', 's',
];

const SCRIPT_RANGES = [
  ['tamil', 0x0b80, 0x0bff],
  ['kannada', 0x0c80, 0x0cff],
  ['devanagari', 0x0900, 0x097f],
];

// GPT-2 style pre-tokenizer, extended with \p{M} so Indic vowel signs stay attached to their letters.
const PRE_TOKEN_RE = /'(?:s|t|re|ve|m|ll|d)(?![\p{L}\p{M}])| ?[\p{L}\p{M}]+| ?\p{N}+| ?[^\s\p{L}\p{M}\p{N}]+|\s+(?!\S)|\s+/gu;

const segmenter =
  typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

/** Split a string into user-perceived characters (grapheme clusters). */
export function graphemes(str) {
  if (segmenter) return Array.from(segmenter.segment(str), (s) => s.segment);
  return Array.from(str);
}

/** Detect the dominant script of a word. */
export function detectScript(str) {
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    for (const [name, lo, hi] of SCRIPT_RANGES) if (cp >= lo && cp <= hi) return name;
    if (/\p{Script=Latin}/u.test(ch)) return 'latin';
  }
  return 'other';
}

/** Deterministic simulated vocabulary ID. IDs 0–255 are reserved for byte tokens, like GPT-2. */
export function tokenId(text) {
  return 256 + (hashString(text) % (VOCAB_SIZE - 257));
}

/** Show whitespace visibly so learners can see that spaces belong to tokens. */
export function displayText(text) {
  return text.replace(/ /g, '·').replace(/\n/g, '↵').replace(/\t/g, '⇥');
}

function splitLatinWord(core) {
  const lower = core.toLowerCase();
  if (COMMON_WORDS.has(lower)) return [{ text: core, reason: 'common' }];
  if (core.length <= 6) return [{ text: core, reason: 'short' }];

  const pieces = [];
  let stem = core;
  let prefix = null;
  let suffix = null;

  const p = PREFIXES.find((x) => lower.startsWith(x) && core.length - x.length >= 4);
  if (p) {
    prefix = core.slice(0, p.length);
    stem = core.slice(p.length);
  }
  const stemLower = stem.toLowerCase();
  const s = SUFFIXES.find((x) => stemLower.endsWith(x) && stem.length - x.length >= 3);
  if (s) {
    suffix = stem.slice(stem.length - s.length);
    stem = stem.slice(0, stem.length - s.length);
  }

  if (prefix) pieces.push({ text: prefix, reason: 'prefix' });
  if (COMMON_WORDS.has(stem.toLowerCase()) || stem.length <= 6) {
    pieces.push({ text: stem, reason: 'stem' });
  } else {
    // Rare stem: break into ~4-character chunks, like BPE falling back to smaller merges.
    for (let i = 0; i < stem.length; i += 4) {
      const rest = stem.length - (i + 4);
      const size = rest > 0 && rest < 2 ? 4 + rest : 4; // avoid 1-letter leftovers
      pieces.push({ text: stem.slice(i, i + size), reason: 'chunk' });
      if (size !== 4) break;
    }
  }
  if (suffix) pieces.push({ text: suffix, reason: 'suffix' });
  return pieces;
}

function splitIndicWord(core) {
  const g = graphemes(core);
  if (g.length <= 2) return [{ text: core, reason: 'shortIndic' }];
  const pieces = [];
  for (let i = 0; i < g.length; i += 2) pieces.push({ text: g.slice(i, i + 2).join(''), reason: 'grapheme' });
  return pieces;
}

/**
 * Tokenize text into simulated subword tokens.
 * @returns {Array<{index:number,id:number,text:string,display:string,start:number,end:number,
 *   kind:'word'|'subword'|'number'|'punct'|'space', reason:string, script:string,
 *   continuation:boolean, wordIndex:number, hue:number}>}
 */
export function tokenize(text) {
  const tokens = [];
  if (!text) return tokens;
  let wordIndex = -1;

  for (const match of text.matchAll(PRE_TOKEN_RE)) {
    const piece = match[0];
    const start = match.index;
    const lead = piece.startsWith(' ') && piece.trim() !== '' ? ' ' : '';
    const core = lead ? piece.slice(1) : piece;
    let parts;
    let kind;

    if (piece.trim() === '') {
      parts = [{ text: piece, reason: 'space' }];
      kind = 'space';
    } else if (/^\p{N}+$/u.test(core)) {
      parts = [];
      for (let i = 0; i < core.length; i += 3) parts.push({ text: core.slice(i, i + 3), reason: 'number' });
      kind = 'number';
    } else if (/^'(?:s|t|re|ve|m|ll|d)$/.test(piece)) {
      parts = [{ text: piece, reason: 'contraction' }];
      kind = 'subword';
    } else if (!/[\p{L}\p{M}]/u.test(core)) {
      parts = core.length <= 3 ? [{ text: core, reason: 'punct' }] : Array.from(core, (c) => ({ text: c, reason: 'punct' }));
      kind = 'punct';
    } else {
      const script = detectScript(core);
      parts = script === 'latin' || script === 'other' ? splitLatinWord(core) : splitIndicWord(core);
      kind = parts.length > 1 ? 'subword' : 'word';
    }

    if (kind === 'word' || kind === 'subword') wordIndex++;
    let offset = start;
    parts.forEach((part, i) => {
      const tokText = i === 0 ? lead + part.text : part.text;
      const index = tokens.length;
      tokens.push({
        index,
        id: tokenId(tokText),
        text: tokText,
        display: displayText(tokText),
        start: offset,
        end: offset + tokText.length,
        kind,
        reason: part.reason,
        script: kind === 'space' || kind === 'punct' || kind === 'number' ? 'none' : detectScript(part.text),
        continuation: i > 0,
        wordIndex: Math.max(0, wordIndex),
        hue: Math.round((index * 137.508) % 360),
      });
      offset += tokText.length;
    });
  }
  return tokens;
}

/** Alternative strategies, used to compare token counts. */
export function characterTokenize(text) {
  return graphemes(text);
}

export function wordTokenize(text) {
  return text.match(/[\p{L}\p{M}\p{N}]+|[^\s\p{L}\p{M}\p{N}]/gu) ?? [];
}

/** Basic statistics shown in the Tokenization module. */
export function tokenStats(text, tokens) {
  const chars = graphemes(text).length;
  const words = wordTokenize(text).filter((w) => /[\p{L}\p{M}\p{N}]/u.test(w)).length;
  return {
    tokens: tokens.length,
    characters: chars,
    words,
    charsPerToken: tokens.length ? chars / tokens.length : 0,
  };
}
