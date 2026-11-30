import { BookOpen, Scissors, Boxes, ScanEye, Layers, Network, Blocks, ChartColumn, FlaskConical } from 'lucide-react';

/** Ordered learning modules. `id` is also the i18n key under `modules.*`. */
export const MODULES = [
  { id: 'introduction', path: '/learn/introduction', icon: BookOpen, accent: '#8b5cf6' },
  { id: 'tokenization', path: '/learn/tokenization', icon: Scissors, accent: '#6366f1' },
  { id: 'embeddings', path: '/learn/embeddings', icon: Boxes, accent: '#3b82f6' },
  { id: 'selfAttention', path: '/learn/self-attention', icon: ScanEye, accent: '#0ea5e9' },
  { id: 'multiHead', path: '/learn/multi-head-attention', icon: Layers, accent: '#06b6d4' },
  { id: 'feedForward', path: '/learn/feed-forward', icon: Network, accent: '#14b8a6' },
  { id: 'architecture', path: '/learn/architecture', icon: Blocks, accent: '#a855f7' },
  { id: 'prediction', path: '/learn/prediction', icon: ChartColumn, accent: '#ec4899' },
  { id: 'playground', path: '/playground', icon: FlaskConical, accent: '#f59e0b' },
];

export function moduleByPath(pathname) {
  return MODULES.find((m) => pathname === m.path || pathname.startsWith(`${m.path}/`));
}

export function neighbours(id) {
  const i = MODULES.findIndex((m) => m.id === id);
  return { prev: i > 0 ? MODULES[i - 1] : null, next: i >= 0 && i < MODULES.length - 1 ? MODULES[i + 1] : null, index: i };
}
