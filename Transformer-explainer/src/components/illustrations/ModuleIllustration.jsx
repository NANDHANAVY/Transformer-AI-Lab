import { useTranslation } from 'react-i18next';

// Original, theme-aware SVG illustrations for each module header.
// Colours come from CSS variables so they adapt to light/dark mode automatically.

const P = 'var(--brand)';
const B = 'var(--brand-2)';
const C = 'var(--brand-3)';
const SURF = 'var(--surface)';
const LINE = 'var(--line)';

function Frame({ children, label }) {
  return (
    <svg viewBox="0 0 220 170" className="h-auto w-full" role="img" aria-label={label}>
      <defs>
        <linearGradient id="ill-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="0.5" stopColor="#2563eb" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="208" height="158" rx="22" fill={SURF} stroke={LINE} />
      {children}
    </svg>
  );
}

const Introduction = () => (
  <>
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <rect x={24 + i * 46} y="118" width="36" height="22" rx="7" fill={P} opacity={0.18 + i * 0.08} />
        <rect x={24 + i * 46} y="34" width="36" height="22" rx="7" fill={C} opacity={0.2 + i * 0.08} />
      </g>
    ))}
    <rect x="34" y="68" width="152" height="40" rx="12" fill="url(#ill-g)" className="glow" />
    <text x="110" y="93" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Transformer</text>
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M${42 + i * 46} 118 V108 M${42 + i * 46} 68 V56`} stroke={B} strokeWidth="2" className="flow-dash" />
    ))}
  </>
);

const Tokenization = () => (
  <>
    <rect x="22" y="30" width="176" height="30" rx="9" fill="var(--surface-2)" stroke={LINE} />
    <text x="110" y="50" textAnchor="middle" fontSize="13" fill="var(--ink)" fontFamily="var(--font-mono)">learning AI</text>
    <path d="M110 64 V84" stroke={B} strokeWidth="2" className="flow-dash" />
    {[
      ['learn', 22, 270],
      ['ing', 92, 200],
      [' AI', 146, 150],
    ].map(([txt, x, h]) => (
      <g key={txt} className="float-y" style={{ animationDelay: `${x * 10}ms` }}>
        <rect x={x} y="92" width={txt.length * 11 + 16} height="30" rx="9" fill={`hsl(${h} 80% 60% / .2)`} stroke={`hsl(${h} 70% 55%)`} />
        <text x={x + (txt.length * 11 + 16) / 2} y="112" textAnchor="middle" fontSize="12" fill="var(--ink)" fontFamily="var(--font-mono)">{txt}</text>
      </g>
    ))}
    {['8137', '278', '9552'].map((id, i) => (
      <text key={id} x={44 + i * 64} y="146" textAnchor="middle" fontSize="10" fill="var(--muted)" fontFamily="var(--font-mono)">#{id}</text>
    ))}
  </>
);

const Embeddings = () => (
  <>
    <line x1="30" y1="140" x2="196" y2="140" stroke={LINE} />
    <line x1="30" y1="140" x2="30" y2="24" stroke={LINE} />
    {[
      [60, 50, P, 'king'],
      [86, 62, P, 'queen'],
      [150, 104, C, 'cat'],
      [170, 88, C, 'dog'],
      [120, 40, B, 'run'],
    ].map(([x, y, c, w]) => (
      <g key={w}>
        <circle cx={x} cy={y} r="7" fill={c} className="pulse-soft" />
        <text x={x + 10} y={y + 4} fontSize="10" fill="var(--muted)">{w}</text>
      </g>
    ))}
    <path d="M60 50 L86 62 M150 104 L170 88" stroke={B} strokeDasharray="3 3" />
    {Array.from({ length: 8 }, (_, i) => (
      <rect key={i} x={36 + i * 19} y="150" width="16" height="8" rx="2" fill={i % 3 ? P : C} opacity={0.3 + (i % 4) * 0.17} />
    ))}
  </>
);

const SelfAttention = () => {
  const xs = [36, 78, 120, 162, 190];
  return (
    <>
      {xs.slice(0, 4).map((x, i) => (
        <path key={i} d={`M150 120 Q ${(150 + x) / 2} 40 ${x} 120`} fill="none" stroke={P} strokeWidth={1 + (i === 1 ? 3.5 : i)} opacity={i === 1 ? 0.9 : 0.35} className="flow-dash-slow" />
      ))}
      {['The', 'cat', 'sat', 'it'].map((w, i) => (
        <g key={w}>
          <rect x={[18, 60, 102, 132][i]} y="120" width="36" height="24" rx="8" fill={i === 3 ? P : 'var(--surface-2)'} stroke={i === 1 ? P : LINE} />
          <text x={[36, 78, 120, 150][i]} y="136" textAnchor="middle" fontSize="11" fill={i === 3 ? '#fff' : 'var(--ink)'}>{w}</text>
        </g>
      ))}
      <text x="110" y="34" textAnchor="middle" fontSize="11" fill="var(--muted)">softmax(QKᵀ/√d)·V</text>
    </>
  );
};

const MultiHead = () => (
  <>
    {[P, B, C, '#ec4899'].map((c, h) => (
      <g key={h} transform={`translate(${22 + (h % 2) * 92} ${24 + Math.floor(h / 2) * 66})`}>
        <rect width="84" height="58" rx="10" fill="var(--surface-2)" stroke={LINE} />
        {Array.from({ length: 16 }, (_, k) => {
          const r = Math.floor(k / 4);
          const col = k % 4;
          const strength = [r === col, col === r - 1, col === 0, Math.abs(r - col) <= 1][h] ? 0.9 : 0.12;
          return <rect key={k} x={8 + col * 18} y={6 + r * 12} width="16" height="10" rx="2" fill={c} opacity={col > r ? 0.04 : strength} />;
        })}
      </g>
    ))}
  </>
);

const FeedForward = () => {
  const layers = [[50, 85, 120], [36, 62, 88, 114, 140], [62, 108]];
  const xs = [40, 110, 180];
  return (
    <>
      {layers.slice(0, 2).map((ys, l) =>
        ys.map((y1) =>
          layers[l + 1].map((y2) => <line key={`${l}${y1}${y2}`} x1={xs[l]} y1={y1} x2={xs[l + 1]} y2={y2} stroke={l ? C : P} opacity="0.3" />),
        ),
      )}
      {layers.map((ys, l) =>
        ys.map((y, i) => <circle key={`${l}-${y}`} cx={xs[l]} cy={y} r="8" fill={[P, B, C][l]} opacity={l === 1 && i % 2 ? 0.35 : 0.95} className={l === 1 ? 'pulse-soft' : ''} style={{ animationDelay: `${i * 300}ms` }} />),
      )}
      <path d="M92 150 Q110 150 112 142 L130 132" stroke="var(--muted)" fill="none" strokeWidth="2" />
      <text x="134" y="154" fontSize="10" fill="var(--muted)">GELU</text>
    </>
  );
};

const Architecture = () => (
  <>
    {[
      [128, 'Softmax', C],
      [104, 'Feed Forward', B],
      [80, 'Add & Norm', 'var(--muted)'],
      [56, 'Attention', P],
      [32, 'Embedding', '#ec4899'],
    ].map(([y, label, c], i) => (
      <g key={label}>
        <rect x="50" y={170 - y - 8} width="120" height="20" rx="6" fill={c} opacity={0.16} stroke={c} />
        <text x="110" y={170 - y + 6} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--ink)">{label}</text>
        {i > 0 && <path d={`M110 ${170 - y + 12} V${170 - y + 16}`} stroke={c} strokeWidth="2" />}
      </g>
    ))}
    <path d="M178 112 C196 112 196 66 178 66" stroke={P} fill="none" strokeWidth="1.5" className="flow-dash" />
    <text x="186" y="94" fontSize="9" fill="var(--muted)">×N</text>
  </>
);

const Prediction = () => (
  <>
    {[0.62, 0.18, 0.1, 0.06, 0.04].map((p, i) => (
      <g key={i}>
        <text x="24" y={40 + i * 24} fontSize="11" fill="var(--ink)" fontFamily="var(--font-mono)">{['tired', 'warm', 'sad', 'on', 'the'][i]}</text>
        <rect x="70" y={30 + i * 24} width={p * 200} height="14" rx="4" fill="url(#ill-g)" opacity={i === 0 ? 1 : 0.55} />
        <text x={76 + p * 200} y={41 + i * 24} fontSize="10" fill="var(--muted)">{Math.round(p * 100)}%</text>
      </g>
    ))}
  </>
);

const Playground = () => (
  <>
    <rect x="22" y="26" width="176" height="28" rx="9" fill="var(--surface-2)" stroke={LINE} />
    <rect x="30" y="35" width="70" height="10" rx="3" fill={P} opacity="0.5" />
    <rect x="22" y="64" width="84" height="80" rx="10" fill="var(--surface-2)" stroke={LINE} />
    {Array.from({ length: 9 }, (_, k) => (
      <rect key={k} x={32 + (k % 3) * 22} y={74 + Math.floor(k / 3) * 22} width="18" height="18" rx="3" fill={B} opacity={[0.9, 0.1, 0.1, 0.4, 0.6, 0.1, 0.2, 0.3, 0.5][k]} />
    ))}
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <line x1="120" y1={80 + i * 24} x2="196" y2={80 + i * 24} stroke={LINE} strokeWidth="4" strokeLinecap="round" />
        <circle cx={140 + i * 20} cy={80 + i * 24} r="7" fill={[P, B, C][i]} />
      </g>
    ))}
  </>
);

const MAP = {
  introduction: Introduction,
  tokenization: Tokenization,
  embeddings: Embeddings,
  selfAttention: SelfAttention,
  multiHead: MultiHead,
  feedForward: FeedForward,
  architecture: Architecture,
  prediction: Prediction,
  playground: Playground,
};

export default function ModuleIllustration({ id }) {
  const { t } = useTranslation();
  const Comp = MAP[id] ?? Introduction;
  return (
    <Frame label={t(`illustrations.${id}`)}>
      <Comp />
    </Frame>
  );
}
