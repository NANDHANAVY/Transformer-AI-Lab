import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext.jsx';
import { palette } from './colors.js';
import FitText from './FitText.jsx';

const KIND_COLORS = {
  io: '#64748b',
  embedding: '#ec4899',
  attention: '#8b5cf6',
  addnorm: '#f59e0b',
  ffn: '#3b82f6',
  output: '#06b6d4',
};

// Decoder-only (GPT-style) layout. `concept` selects the explanation shown when the block is clicked.
const DECODER_ONLY = {
  width: 560,
  height: 760,
  blocks: [
    { id: 'input', concept: 'input', kind: 'io', x: 100, y: 20, w: 260, h: 40 },
    { id: 'tokenizer', concept: 'tokenizer', kind: 'io', x: 100, y: 86, w: 260, h: 40 },
    { id: 'embedding', concept: 'embedding', kind: 'embedding', x: 100, y: 152, w: 260, h: 44 },
    { id: 'positional', concept: 'positional', kind: 'embedding', x: 400, y: 152, w: 140, h: 44 },
    { id: 'attention', concept: 'attention', kind: 'attention', x: 100, y: 270, w: 260, h: 48 },
    { id: 'addnorm1', concept: 'addnorm', kind: 'addnorm', x: 100, y: 342, w: 260, h: 36 },
    { id: 'ffn', concept: 'ffn', kind: 'ffn', x: 100, y: 402, w: 260, h: 48 },
    { id: 'addnorm2', concept: 'addnorm', kind: 'addnorm', x: 100, y: 474, w: 260, h: 36 },
    { id: 'linear', concept: 'linear', kind: 'output', x: 100, y: 566, w: 260, h: 40 },
    { id: 'softmax', concept: 'softmax', kind: 'output', x: 100, y: 630, w: 260, h: 40 },
    { id: 'output', concept: 'output', kind: 'io', x: 100, y: 694, w: 260, h: 44 },
  ],
  containers: [{ x: 70, y: 246, w: 340, h: 290, labelKey: 'blockN' }],
  arrows: [
    'M230 60 V86', 'M230 126 V152', 'M230 196 V212', 'M470 196 V222 H242', 'M230 232 V270', 'M230 318 V342',
    'M230 378 V402', 'M230 450 V474', 'M230 510 V566', 'M230 606 V630', 'M230 670 V694',
  ],
  residuals: ['M230 254 H390 V360 H362', 'M230 390 H390 V492 H362'],
  plus: [{ x: 230, y: 222 }],
  order: ['input', 'tokenizer', 'embedding', 'positional', 'attention', 'addnorm1', 'ffn', 'addnorm2', 'linear', 'softmax', 'output'],
};

const ENCODER_DECODER = {
  width: 640,
  height: 780,
  blocks: [
    { id: 'enc-input', concept: 'input', kind: 'io', x: 60, y: 20, w: 220, h: 40, labelKey: 'encInput' },
    { id: 'enc-embedding', concept: 'embedding', kind: 'embedding', x: 60, y: 82, w: 220, h: 44, labelKey: 'embPos' },
    { id: 'enc-attention', concept: 'attention', kind: 'attention', x: 60, y: 172, w: 220, h: 46, labelKey: 'selfAttention' },
    { id: 'enc-addnorm1', concept: 'addnorm', kind: 'addnorm', x: 60, y: 234, w: 220, h: 32 },
    { id: 'enc-ffn', concept: 'ffn', kind: 'ffn', x: 60, y: 282, w: 220, h: 46 },
    { id: 'enc-addnorm2', concept: 'addnorm', kind: 'addnorm', x: 60, y: 344, w: 220, h: 32 },
    { id: 'dec-input', concept: 'input', kind: 'io', x: 360, y: 20, w: 220, h: 40, labelKey: 'decInput' },
    { id: 'dec-embedding', concept: 'embedding', kind: 'embedding', x: 360, y: 82, w: 220, h: 44, labelKey: 'embPos' },
    { id: 'dec-attention', concept: 'attention', kind: 'attention', x: 360, y: 172, w: 220, h: 46, labelKey: 'maskedAttention' },
    { id: 'dec-addnorm1', concept: 'addnorm', kind: 'addnorm', x: 360, y: 234, w: 220, h: 32 },
    { id: 'dec-cross', concept: 'crossAttention', kind: 'attention', x: 360, y: 282, w: 220, h: 46 },
    { id: 'dec-addnorm2', concept: 'addnorm', kind: 'addnorm', x: 360, y: 344, w: 220, h: 32 },
    { id: 'dec-ffn', concept: 'ffn', kind: 'ffn', x: 360, y: 392, w: 220, h: 46 },
    { id: 'dec-addnorm3', concept: 'addnorm', kind: 'addnorm', x: 360, y: 454, w: 220, h: 32 },
    { id: 'linear', concept: 'linear', kind: 'output', x: 360, y: 590, w: 220, h: 40 },
    { id: 'softmax', concept: 'softmax', kind: 'output', x: 360, y: 652, w: 220, h: 40 },
    { id: 'output', concept: 'output', kind: 'io', x: 360, y: 714, w: 220, h: 44 },
  ],
  containers: [
    { x: 40, y: 150, w: 260, h: 246, labelKey: 'encoderN' },
    { x: 340, y: 150, w: 260, h: 356, labelKey: 'decoderN' },
  ],
  arrows: [
    'M170 60 V82', 'M170 126 V172', 'M170 218 V234', 'M170 266 V282', 'M170 328 V344',
    'M470 60 V82', 'M470 126 V172', 'M470 218 V234', 'M470 266 V282', 'M470 328 V344', 'M470 376 V392', 'M470 438 V454',
    'M470 486 V590', 'M470 630 V652', 'M470 692 V714',
  ],
  crossArrow: 'M170 376 V420 H320 V305 H360',
  residuals: [],
  plus: [],
  order: ['enc-input', 'enc-embedding', 'enc-attention', 'enc-addnorm1', 'enc-ffn', 'enc-addnorm2', 'dec-input', 'dec-embedding', 'dec-attention', 'dec-addnorm1', 'dec-cross', 'dec-addnorm2', 'dec-ffn', 'dec-addnorm3', 'linear', 'softmax', 'output'],
};

export const ARCHITECTURES = { decoder: DECODER_ONLY, encdec: ENCODER_DECODER };

/**
 * Clickable Transformer architecture. Arrows animate to show information flow; `activeId` highlights
 * the current step during playback. Blocks are keyboard-accessible buttons.
 */
export default function ArchitectureDiagram({ variant = 'decoder', selectedId, activeId, onSelect, numLayers = 2 }) {
  const { t } = useTranslation();
  const { isDark, motionEnabled } = useTheme();
  const p = palette(isDark);
  const arch = ARCHITECTURES[variant];
  const focusId = activeId ?? selectedId;

  return (
    <div className="diagram-scroll">
      <svg viewBox={`0 0 ${arch.width} ${arch.height}`} width="100%" style={{ '--diagram-min': '420px', maxHeight: 820 }} role="group" aria-label={t('architecture.diagramAria')}>
        <defs>
          <marker id="arch-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={p.muted} />
          </marker>
          <marker id="arch-arrow-brand" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={p.pos} />
          </marker>
        </defs>

        {arch.containers.map((c) => (
          <g key={c.labelKey}>
            <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={18} fill={p.pos} fillOpacity={0.05} stroke={p.pos} strokeOpacity={0.4} strokeDasharray="6 4" />
            <text x={c.x + 12} y={c.y + c.h - 10} fontSize="11" fontWeight="700" fill={p.pos}>
              {t(`architecture.labels.${c.labelKey}`, { n: numLayers })}
            </text>
          </g>
        ))}

        {arch.arrows.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={p.muted} strokeWidth={2} markerEnd="url(#arch-arrow)" className={motionEnabled ? 'flow-dash' : ''} />
        ))}
        {arch.residuals.map((d, i) => (
          <g key={`r${i}`}>
            <path d={d} fill="none" stroke={KIND_COLORS.addnorm} strokeWidth={1.6} strokeDasharray="5 4" markerEnd="url(#arch-arrow)" />
          </g>
        ))}
        {arch.residuals.length > 0 && (
          <text x={396} y={310} fontSize="10" fill={KIND_COLORS.addnorm} transform="rotate(90 396 310)">
            {t('architecture.labels.residual')}
          </text>
        )}
        {arch.crossArrow && (
          <g>
            <path d={arch.crossArrow} fill="none" stroke={p.pos} strokeWidth={2.2} markerEnd="url(#arch-arrow-brand)" className={motionEnabled ? 'flow-dash' : ''} />
            <text x={200} y={414} fontSize="10" fill={p.pos}>
              {t('architecture.labels.encoderOutput')}
            </text>
          </g>
        )}
        {arch.plus.map((pt, i) => (
          <g key={`p${i}`}>
            <circle cx={pt.x} cy={pt.y} r={10} fill={p.surface} stroke={p.muted} strokeWidth={1.5} />
            <path d={`M${pt.x - 5} ${pt.y} H${pt.x + 5} M${pt.x} ${pt.y - 5} V${pt.y + 5}`} stroke={p.ink} strokeWidth={1.8} />
          </g>
        ))}

        {arch.blocks.map((b) => {
          const color = KIND_COLORS[b.kind];
          const isFocus = focusId === b.id;
          const isSelected = selectedId === b.id;
          const label = t(`architecture.labels.${b.labelKey ?? b.concept}`);
          return (
            <g
              key={b.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={label}
              onClick={() => onSelect?.(b.id, b.concept)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect?.(b.id, b.concept);
                }
              }}
              cursor="pointer"
              className="focus:outline-none [&:focus-visible>rect]:stroke-[3px]"
            >
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={12}
                fill={color}
                fillOpacity={isFocus ? 0.32 : 0.12}
                stroke={color}
                strokeWidth={isFocus ? 2.5 : 1.2}
                className={isFocus && motionEnabled ? 'glow' : ''}
                style={{ transition: 'fill-opacity 250ms, stroke-width 250ms' }}
              />
              <FitText maxWidth={b.w - 16} x={b.x + b.w / 2} y={b.y + b.h / 2 + 4.5} textAnchor="middle" fontSize={b.w < 160 ? 11 : 13} fontWeight="600" fill={p.ink} pointerEvents="none">
                {label}
              </FitText>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
