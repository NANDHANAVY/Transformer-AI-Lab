# Transformer AI Lab

**Understand how Transformers think — interactively, visually, and in your own language.**

Transformer AI Lab is an educational web app that walks a beginner through how Transformers and
large language models (LLMs) work, from raw text to the next predicted token. Every concept has
live, state-driven visualizations: type a sentence once and watch it flow through tokenization,
embeddings, self-attention, multi-head attention, the feed-forward network, the full architecture
and next-token prediction.

The interface is available in **English, தமிழ் (Tamil), ಕನ್ನಡ (Kannada), हिन्दी (Hindi), Thanglish
and Kanglish**, and switches instantly without reloading the page.

## Features

| Module | What you can do |
| --- | --- |
| 1. Introduction | Interactive NLP timeline, animated RNN vs LSTM vs Transformer comparison, applications |
| 2. Tokenization | Live or button-triggered tokenization, coloured tokens with IDs, counts, per-token explanations, char/word/subword comparison |
| 3. Embeddings | Token embedding + positional encoding = input, embedding matrix, 2-D PCA embedding space, cosine similarity, positional-encoding heatmap and waves |
| 4. Self-Attention | 7-step animated walkthrough (tokens → Q/K/V → scores → softmax → weighted sum → context), attention diagram with flowing particles, heatmap with hover explanations and click-to-highlight |
| 5. Multi-Head Attention | 1–8 heads, small-multiple heatmaps, head comparison with difference map, concat + W_O view |
| 6. Feed-Forward Network | Animated neural-network diagram, configurable hidden neurons and activation (ReLU/GELU/SiLU/Tanh), activation curve |
| 7. Architecture | Clickable decoder-only (GPT) and encoder–decoder diagrams, play-through of the data flow with your sentence's live values, model-size comparison |
| 8. Next-Token Prediction | Probability chart, temperature / top-k / top-p, sampling vs greedy, autoregressive generation |
| 9. Playground | Every setting and every view in one workspace |

Also included: light/dark themes, an animation switch (respects `prefers-reduced-motion`),
learning-progress tracking, persistence of your sentence/settings/progress in `localStorage`,
keyboard navigation, ARIA labels, responsive layouts down to small phones, and code-split pages.

## Real maths, simulated model

Everything runs in the browser — no server, no API keys, works offline after loading.

- **Real computations:** scaled dot-product attention (`softmax(QKᵀ/√d)·V`), causal masking,
  multi-head concatenation and output projection, sinusoidal positional encoding, layer
  normalisation, residual connections, ReLU/GELU/SiLU/Tanh, PCA, temperature, top-k, top-p,
  renormalisation and sampling.
- **Simulated values:** the tokenizer vocabulary and IDs, embedding and weight values (seeded,
  untrained), a small per-head "pattern bias" that imitates specialisations real trained heads
  learn, and next-token logits (a small phrase table plus word-category fallbacks).

Every simulated output is marked with a **Simulated** badge. The app never presents simulated
numbers as output from a real trained model.

## Tech stack

React 19 · Vite 7 · Tailwind CSS 4 · React Router 7 · i18next / react-i18next · D3.js · Framer Motion ·
Recharts · Lucide icons · Vitest

## Getting started

Requirements: **Node.js 20.19+** (or 22.12+) and npm.

```bash
npm install        # install dependencies
npm run dev        # start the dev server at http://localhost:5173
```

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests for the model services (tokenizer, attention, softmax, top-k/top-p, …) |
| `npm run check:i18n` | Verify every locale has exactly the same keys and `{{placeholders}}` as English |

## Production build and deployment

```bash
npm run build
npm run preview    # optional local check
```

`dist/` is a static site. The app uses client-side routing, so the host must serve `index.html`
for unknown paths:

- **Netlify:** `public/_redirects` is already included.
- **Vercel:** `vercel.json` is already included.
- **GitHub Pages / sub-path hosting:** build with the base path, then copy `index.html` to `404.html`:
  ```bash
  VITE_BASE=/your-repo-name/ npm run build
  cp dist/index.html dist/404.html
  ```
  (In PowerShell: `$env:VITE_BASE='/your-repo-name/'; npm run build`.)

## Project structure

```
src/
  services/        Pure, deterministic model code (unit-tested, no React)
    math.js          seeded PRNG, softmax, layerNorm, matmul, cosine
    tokenizer.js     simulated subword tokenizer (GPT-2-style pre-tokenization, Indic grapheme chunks)
    embedding.js     semantic embeddings, sinusoidal positional encoding, PCA
    attention.js     Q/K/V, scaled dot-product attention, head patterns, causal mask
    mlp.js           feed-forward network and activation functions
    transformer.js   full forward pass across layers
    prediction.js    logits, temperature, top-k, top-p, sampling
  context/         TransformerContext (central state), ThemeContext, LanguageContext
  hooks/           useTransformer, useAttention, useTokenizer, useDebounce
  components/      Header, Sidebar, LanguageSelector, ThemeToggle, TokenDisplay, AttentionHeatmap,
                   AttentionDiagram, EmbeddingVisualizer, NeuralNetworkDiagram, ProbabilityChart, …
    viz/             ArchitectureDiagram, PositionalEncodingChart, ActivationChart, VectorStrip, colours
    illustrations/   Original SVG illustrations (hero animation, module art, RNN/LSTM comparison)
    ui/              Controls, module layout, sentence input, model settings panel
  pages/           Home, Introduction, Tokenization, Embeddings, SelfAttention, MultiHeadAttention,
                   FeedForward, Architecture, Prediction, Playground, About, NotFound
  locales/         en, ta, kn, hi, thanglish, kanglish (translation.json each)
  styles/          global.css (theme tokens), animations.css, responsive.css
scripts/
  check-translations.mjs
```

## Adding a language

1. Copy `src/locales/en/translation.json` to `src/locales/<code>/translation.json` and translate
   the values. Keep every key and every `{{placeholder}}` unchanged.
2. Add an entry to `LANGUAGES` in `src/i18n.js` (`code`, `nativeName`, `englishName`, `htmlLang`).
3. Run `npm run check:i18n` — it fails if anything is missing, extra, empty or mismatched.

Locales are loaded lazily, so a new language does not increase the initial download.

## Accessibility

- Full keyboard support: skip link, focus styles, keyboard-operable diagrams, arrow-key navigation
  in attention heatmaps, accessible language listbox.
- ARIA labels and text descriptions for every chart and diagram; `<html lang>` follows the
  interface language so screen readers pronounce text correctly.
- Light and dark themes with accessible contrast; an animation toggle in the header that also
  honours the operating system's reduced-motion preference.

## Credits

Inspired by the educational goals of [Transformer Explainer](https://poloclub.github.io/transformer-explainer/)
(Polo Club of Data Science, Georgia Tech). This project is an independent implementation with its
own design. Background reading: Vaswani et al., *Attention Is All You Need* (2017).
