# CLAUDE.md – Transformer AI Lab (Multilingual Transformer Explainer)

Source of truth for requirements: `master_prompt.txt` (sections 1–14). Its last section,
"DEVELOPMENT STATUS", tracks what is done and what is left. Update both files at each milestone.

## Commands
- `npm run dev` – Vite dev server (http://localhost:5173)
- `npm run build` – production build to `dist/` (must pass before calling work done)
- `npm run preview` – serve the built app
- `npm test` – Vitest unit tests (`src/services/services.test.js`, 26 tests)
- `npm run check:i18n` – every locale must have exactly the same keys + `{{placeholders}}` as `en`;
  also fails if a literal `t('key')` used in code is missing from `en`
- `node scripts/check-translations.mjs --list-used` – list keys referenced in code

## Stack (pinned majors)
React 19 · Vite 7 · Tailwind CSS 4 (`@tailwindcss/vite`, no tailwind.config) · react-router-dom 7 ·
i18next 25 + react-i18next 15 · framer-motion 12 · d3 7 · recharts 3 · lucide-react 1.x · vitest 3.
JavaScript (JSX), not TypeScript. lucide-react 1.x has no brand icons (no `Github`); verify icon names
with `node -e "console.log(!!require('lucide-react').IconName)"`.

## Architecture
- `src/services/` – pure, deterministic, unit-tested model code (no React):
  - `math.js` seeded PRNG (mulberry32), FNV hash, matmul, softmax, layerNorm, cosine
  - `tokenizer.js` simulated subword tokenizer; GPT-2-style pre-tokenize regex (+\p{M} for Indic);
    Indic scripts split into 2-grapheme chunks (Intl.Segmenter); IDs = hash mod 50257 (labelled simulated)
  - `embedding.js` semantic-category centroids + hash noise; sinusoidal PE (real formula); PCA 2D
  - `attention.js` real Q/K/V math on seeded weights. score = α·q·k/√d + headPatternBias (α = 0.5 for
    patterned heads, 1 for 'diffuse'; shown openly in the UI). Patterns cycle per head: coreference,
    previous, first, local, self, content, longRange, diffuse. Causal mask.
  - `mlp.js` W1 → activation (relu/gelu/silu/tanh) → W2
  - `transformer.js` `runModel(tokens, settings)` – post-norm forward pass; DEFAULT_SETTINGS, LIMITS
  - `prediction.js` simulated logits (NGRAMS table + CATEGORY_FALLBACK) + real temperature/top-k/top-p
- `src/context/`
  - `TransformerContext.jsx` – single source of truth (useReducer): input text, settings, selected
    token/layer/head, compareHead, heatmap highlight, progress, generation history. Persisted to
    localStorage `tal-state-v1` (debounced). Model/prediction recomputed from a 180 ms debounced input.
    Exports `DEFAULT_TEXT`, `EXAMPLE_SENTENCES`. Access via `useTransformer()` (hooks/).
  - `ThemeContext.jsx` – light/dark (`.dark` on <html>) + animation toggle (`.reduce-motion` on <html>,
    framer `MotionConfig`); keys `tal-theme`, `tal-motion`. Use `useMotionEnabled()` before particles.
  - `LanguageContext.jsx` – `changeLanguage` (no reload), sets `<html lang>`; key `tal-language`
- `src/i18n.js` – LANGUAGES list + i18next with a tiny lazy backend over `import.meta.glob` (one chunk per locale)
- `src/components/` – master-prompt components at top level (Header, Sidebar, LanguageSelector,
  ThemeToggle, TokenDisplay, AttentionHeatmap, AttentionDiagram, EmbeddingVisualizer,
  NeuralNetworkDiagram, ProbabilityChart, Layout, Footer, Logo, ErrorBoundary);
  `viz/` (ArchitectureDiagram, PositionalEncodingChart, ActivationChart, VectorStrip, FitText, colors.js,
  explain.js), `illustrations/` (ModuleIllustration, HeroArchitecture, SequenceComparison),
  `ui/` (Controls: SimulatedBadge/InfoTip/Slider/Toggle/Segmented/Tabs/Stat/ConceptCard/Takeaways;
  ModuleLayout: ModuleHeader/ModuleFooterNav/Section; SentenceInput; ModelControls; PageLoader)
- `src/pages/` – 11 pages + NotFound, lazy-loaded in `App.jsx`, each wrapped in ErrorBoundary
- `src/config/modules.js` – ordered modules (id = i18n key under `modules.*`, path, icon, accent)

## Conventions
- Every user-visible string goes through `t()`; add the key to **all six** locales, then `npm run check:i18n`.
- Simulated outputs show `<SimulatedBadge />`; never present simulated values as real model output.
- Theme colours via CSS variables mapped in `@theme inline`: `bg-bg`, `bg-surface`, `bg-surface-2`,
  `text-ink`, `text-muted`, `border-line`, `text-brand` (purple), `text-brand-2` (blue), `text-brand-3` (cyan).
  JS colours for SVG come from `components/viz/colors.js` (`palette(isDark)`).
- Buttons: use `btn btn-primary` / `btn btn-secondary` / `btn btn-ghost` together (Tailwind 4 cannot
  `@apply` a custom class inside another).
- User input is never translated or modified when the UI language changes.

## Gotchas learned (keep)
- Grid/flex children that contain fixed-width SVGs need `min-w-0` (the shared `Section` has it) or the
  page overflows horizontally on mobile.
- Tooltips inside `.diagram-scroll` / `overflow` containers get clipped – use `position: fixed` from
  `getBoundingClientRect()` (see AttentionHeatmap `tipStyle`).
- Translated labels inside fixed-width SVG boxes: wrap with `viz/FitText.jsx` (compresses only if too long).
- Don't export non-component values from page files (breaks Vite fast refresh → full reload).
- Playwright MCP screenshots must be saved inside the project (`.playwright-mcp/`, gitignored).
- The user also looks at the Playwright MCP Chrome window. `browser_resize` pins the page size
  (e.g. 1440 wide inside a 1366 window → page looks clipped on the right/bottom). After testing,
  resize back to the user's window (1365×637 on their maximized laptop window).
- The mobile drawer locks body scroll; Layout closes it when the window crosses `lg` (1024px).
- Indic text needs extra line-height (`:lang(ta|kn|hi)` rule in global.css); fonts: Noto Sans Tamil/Kannada/Devanagari.

## Progress
See "DEVELOPMENT STATUS" at the end of `master_prompt.txt`.
