import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { tokenize } from '../services/tokenizer.js';
import { runModel, DEFAULT_SETTINGS, LIMITS } from '../services/transformer.js';
import { predictNext } from '../services/prediction.js';
import { useDebouncedValue } from '../hooks/useDebounce.js';
import { clamp } from '../services/math.js';

export const DEFAULT_TEXT = 'The cat sat on the mat because it was';
const STORAGE_KEY = 'tal-state-v1';

export const EXAMPLE_SENTENCES = [
  { id: 'cat', text: 'The cat sat on the mat because it was' },
  { id: 'hello', text: 'Hello, how are you?' },
  { id: 'ai', text: 'Artificial intelligence is changing the' },
  { id: 'fox', text: 'The quick brown fox jumps over the lazy dog' },
  { id: 'attention', text: 'Attention is all you need' },
  { id: 'ta', text: 'நான் தமிழ் கற்றுக்கொள்கிறேன்' },
  { id: 'kn', text: 'ನಾನು ಕನ್ನಡ ಕಲಿಯುತ್ತಿದ್ದೇನೆ' },
  { id: 'hi', text: 'मैं हिंदी सीख रहा हूँ' },
  { id: 'thanglish', text: 'Naan inniku school ku poren' },
  { id: 'kanglish', text: 'Naanu ivattu college ge hogtini' },
];

const initialState = {
  inputText: DEFAULT_TEXT,
  settings: DEFAULT_SETTINGS,
  selectedToken: 7,
  selectedLayer: 0,
  selectedHead: 0,
  compareHead: 1,
  highlight: null, // { from, to } – heatmap cell the user clicked
  progress: { visited: [], completed: [] },
  history: [], // tokens appended by the prediction module
};

function sanitizeSettings(s) {
  const merged = { ...DEFAULT_SETTINGS, ...s };
  return {
    ...merged,
    dModel: clamp(Math.round(merged.dModel), ...LIMITS.dModel),
    numHeads: clamp(Math.round(merged.numHeads), ...LIMITS.numHeads),
    numLayers: clamp(Math.round(merged.numLayers), ...LIMITS.numLayers),
    mlpHidden: clamp(Math.round(merged.mlpHidden), ...LIMITS.mlpHidden),
    temperature: clamp(Number(merged.temperature), ...LIMITS.temperature),
    topK: clamp(Math.round(merged.topK), ...LIMITS.topK),
    topP: clamp(Number(merged.topP), ...LIMITS.topP),
    causal: Boolean(merged.causal),
    activation: ['relu', 'gelu', 'silu', 'tanh'].includes(merged.activation) ? merged.activation : 'gelu',
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const saved = JSON.parse(raw);
    return {
      ...initialState,
      ...saved,
      inputText: typeof saved.inputText === 'string' ? saved.inputText.slice(0, LIMITS.maxChars) : DEFAULT_TEXT,
      settings: sanitizeSettings(saved.settings),
      progress: {
        visited: Array.isArray(saved.progress?.visited) ? saved.progress.visited : [],
        completed: Array.isArray(saved.progress?.completed) ? saved.progress.completed : [],
      },
      history: Array.isArray(saved.history) ? saved.history.slice(-20) : [],
      highlight: null,
    };
  } catch {
    return initialState;
  }
}

function addUnique(list, id) {
  return list.includes(id) ? list : [...list, id];
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_INPUT':
      return { ...state, inputText: action.text.slice(0, LIMITS.maxChars), highlight: null };
    case 'APPEND_TOKEN': {
      const inputText = (state.inputText + action.token).slice(0, LIMITS.maxChars);
      return { ...state, inputText, history: [...state.history, action.token].slice(-20) };
    }
    case 'CLEAR_HISTORY':
      return { ...state, history: [] };
    case 'SET_SETTING': {
      const settings = sanitizeSettings({ ...state.settings, [action.key]: action.value });
      return {
        ...state,
        settings,
        selectedHead: Math.min(state.selectedHead, settings.numHeads - 1),
        compareHead: Math.min(state.compareHead, settings.numHeads - 1),
        selectedLayer: Math.min(state.selectedLayer, settings.numLayers - 1),
      };
    }
    case 'RESET_SETTINGS':
      return { ...state, settings: DEFAULT_SETTINGS, selectedHead: 0, compareHead: 1, selectedLayer: 0 };
    case 'SELECT_TOKEN':
      return { ...state, selectedToken: Math.max(0, action.index), highlight: null };
    case 'SELECT_LAYER':
      return { ...state, selectedLayer: clamp(action.layer, 0, state.settings.numLayers - 1) };
    case 'SELECT_HEAD':
      return { ...state, selectedHead: clamp(action.head, 0, state.settings.numHeads - 1) };
    case 'SET_COMPARE_HEAD':
      return { ...state, compareHead: clamp(action.head, 0, state.settings.numHeads - 1) };
    case 'SET_HIGHLIGHT':
      return {
        ...state,
        highlight: action.cell,
        selectedToken: action.cell ? action.cell.from : state.selectedToken,
      };
    case 'VISIT_MODULE':
      if (state.progress.visited.includes(action.id)) return state;
      return { ...state, progress: { ...state.progress, visited: addUnique(state.progress.visited, action.id) } };
    case 'COMPLETE_MODULE':
      return {
        ...state,
        progress: {
          visited: addUnique(state.progress.visited, action.id),
          completed: action.done === false
            ? state.progress.completed.filter((m) => m !== action.id)
            : addUnique(state.progress.completed, action.id),
        },
      };
    case 'RESET_PROGRESS':
      return { ...state, progress: { visited: [], completed: [] } };
    case 'RESET_PLAYGROUND':
      return { ...state, inputText: DEFAULT_TEXT, settings: DEFAULT_SETTINGS, selectedToken: 7, selectedLayer: 0, selectedHead: 0, compareHead: 1, highlight: null, history: [] };
    default:
      return state;
  }
}

const TransformerContext = createContext(null);

export function TransformerProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  // Persist (debounced) so learners keep their sentence, settings and progress between visits.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const { highlight: _ignored, ...persisted } = state;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
      } catch {
        /* storage full or unavailable */
      }
    }, 300);
    return () => clearTimeout(id);
  }, [state]);

  // Expensive work runs on a debounced copy of the input so typing stays smooth.
  const debouncedText = useDebouncedValue(state.inputText, 180);
  const allTokens = useMemo(() => tokenize(debouncedText), [debouncedText]);
  const tokens = useMemo(() => allTokens.slice(0, LIMITS.maxTokens), [allTokens]);

  const { dModel, numHeads, numLayers, causal, mlpHidden, activation, temperature, topK, topP } = state.settings;
  const model = useMemo(
    () => runModel(tokens, { dModel, numHeads, numLayers, causal, mlpHidden, activation }),
    [tokens, dModel, numHeads, numLayers, causal, mlpHidden, activation],
  );
  const prediction = useMemo(
    () => predictNext(debouncedText, { temperature, topK, topP }),
    [debouncedText, temperature, topK, topP],
  );

  const setInput = useCallback((text) => dispatch({ type: 'SET_INPUT', text }), []);
  const setSetting = useCallback((key, value) => dispatch({ type: 'SET_SETTING', key, value }), []);
  const actions = useMemo(
    () => ({
      setInput,
      setSetting,
      resetSettings: () => dispatch({ type: 'RESET_SETTINGS' }),
      selectToken: (index) => dispatch({ type: 'SELECT_TOKEN', index }),
      selectLayer: (layer) => dispatch({ type: 'SELECT_LAYER', layer }),
      selectHead: (head) => dispatch({ type: 'SELECT_HEAD', head }),
      setCompareHead: (head) => dispatch({ type: 'SET_COMPARE_HEAD', head }),
      setHighlight: (cell) => dispatch({ type: 'SET_HIGHLIGHT', cell }),
      appendToken: (token) => dispatch({ type: 'APPEND_TOKEN', token }),
      clearHistory: () => dispatch({ type: 'CLEAR_HISTORY' }),
      visitModule: (id) => dispatch({ type: 'VISIT_MODULE', id }),
      completeModule: (id, done = true) => dispatch({ type: 'COMPLETE_MODULE', id, done }),
      resetProgress: () => dispatch({ type: 'RESET_PROGRESS' }),
      resetPlayground: () => dispatch({ type: 'RESET_PLAYGROUND' }),
    }),
    [setInput, setSetting],
  );

  const selectedToken = tokens.length ? Math.min(state.selectedToken, tokens.length - 1) : 0;

  const value = useMemo(
    () => ({
      ...state,
      ...actions,
      selectedToken,
      tokens,
      totalTokens: allTokens.length,
      truncated: allTokens.length > tokens.length,
      model,
      prediction,
      isUpdating: debouncedText !== state.inputText,
    }),
    [state, actions, selectedToken, tokens, allTokens.length, model, prediction, debouncedText],
  );

  return <TransformerContext.Provider value={value}>{children}</TransformerContext.Provider>;
}

export function useTransformerContext() {
  const ctx = useContext(TransformerContext);
  if (!ctx) throw new Error('useTransformer must be used inside <TransformerProvider>');
  return ctx;
}
