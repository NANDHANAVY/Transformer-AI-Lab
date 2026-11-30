import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';

const ThemeContext = createContext(null);
const THEME_KEY = 'tal-theme';
const MOTION_KEY = 'tal-motion';

function systemPrefersDark() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

function systemPrefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => read(THEME_KEY) ?? (systemPrefersDark() ? 'dark' : 'light'));
  // Animations default to the OS "reduce motion" setting; users can override it in the header.
  const [motionEnabled, setMotionEnabled] = useState(() => {
    const saved = read(MOTION_KEY);
    return saved ? saved === 'on' : !systemPrefersReducedMotion();
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', !motionEnabled);
    try {
      localStorage.setItem(MOTION_KEY, motionEnabled ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  }, [motionEnabled]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const toggleMotion = useCallback(() => setMotionEnabled((m) => !m), []);

  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', setTheme, toggleTheme, motionEnabled, toggleMotion }),
    [theme, toggleTheme, motionEnabled, toggleMotion],
  );

  return (
    <ThemeContext.Provider value={value}>
      <MotionConfig reducedMotion={motionEnabled ? 'never' : 'always'}>{children}</MotionConfig>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}

export function useMotionEnabled() {
  return useTheme().motionEnabled;
}
