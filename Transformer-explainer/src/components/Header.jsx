import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';
import Logo from './Logo.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import ThemeToggle, { MotionToggle } from './ThemeToggle.jsx';

export const NAV_LINKS = [
  { to: '/', key: 'home', end: true },
  { to: '/learn', key: 'learn' },
  { to: '/playground', key: 'playground' },
  { to: '/learn/architecture', key: 'architecture', end: true },
  { to: '/about', key: 'about' },
];

export default function Header({ menuOpen, onToggleMenu }) {
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-white">
        {t('nav.skipToContent')}
      </a>
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-3 sm:px-5">
        <button
          type="button"
          className="btn btn-ghost touch-target min-h-10 px-2 lg:hidden"
          onClick={onToggleMenu}
          aria-expanded={menuOpen}
          aria-controls="mobile-drawer"
          aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
        >
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
        <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-lg">
          <Logo size={32} />
          <span className="truncate font-display text-base font-bold sm:text-lg">{t('app.name')}</span>
        </Link>
        <nav aria-label={t('nav.mainNav')} className="ml-4 hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.key}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive ? 'bg-brand/10 text-brand' : 'text-muted hover:bg-surface-2 hover:text-ink'
                    }`
                  }
                >
                  {t(`nav.${link.key}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-0.5">
          <LanguageSelector />
          <MotionToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
