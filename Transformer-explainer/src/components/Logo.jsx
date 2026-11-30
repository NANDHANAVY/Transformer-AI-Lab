export default function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="0.55" stopColor="#2563eb" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#logo-g)" />
      <path d="M18 20 L32 44 M18 20 L46 32 M32 44 L46 32 M18 44 L46 20" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
      <g fill="#fff">
        <circle cx="18" cy="20" r="5" />
        <circle cx="46" cy="20" r="4" />
        <circle cx="46" cy="32" r="5" />
        <circle cx="18" cy="44" r="4" />
        <circle cx="32" cy="44" r="5" />
      </g>
    </svg>
  );
}
