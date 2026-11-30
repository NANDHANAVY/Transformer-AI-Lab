import { useTranslation } from 'react-i18next';
import { Sun, Moon, Sparkles, Pause } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext.jsx';

export default function ThemeToggle() {
  const { t } = useTranslation();
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? t('theme.toLight') : t('theme.toDark');
  return (
    <button type="button" onClick={toggleTheme} className="btn btn-ghost touch-target min-h-10 px-2.5" aria-label={label} title={label}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? 'moon' : 'sun'}
          initial={{ rotate: -90, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          exit={{ rotate: 90, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="grid place-items-center"
        >
          {isDark ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

/** Lets users switch animations off regardless of their OS setting. */
export function MotionToggle() {
  const { t } = useTranslation();
  const { motionEnabled, toggleMotion } = useTheme();
  const label = motionEnabled ? t('theme.motionOff') : t('theme.motionOn');
  return (
    <button
      type="button"
      onClick={toggleMotion}
      className="btn btn-ghost touch-target min-h-10 px-2.5"
      aria-label={label}
      title={label}
      aria-pressed={!motionEnabled}
    >
      {motionEnabled ? <Sparkles size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
    </button>
  );
}
