import { useMemo } from 'react';
import { tokenize, tokenStats } from '../services/tokenizer.js';
import { useDebouncedValue } from './useDebounce.js';

/** Tokenize a local piece of text (independent of the shared playground sentence). */
export function useTokenizer(text, delay = 120) {
  const debounced = useDebouncedValue(text, delay);
  return useMemo(() => {
    const tokens = tokenize(debounced);
    return { tokens, stats: tokenStats(debounced, tokens), text: debounced };
  }, [debounced]);
}
