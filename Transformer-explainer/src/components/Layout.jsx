import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import Header, { NAV_LINKS } from './Header.jsx';
import Sidebar from './Sidebar.jsx';
import Footer from './Footer.jsx';
import PageLoader from './ui/PageLoader.jsx';

export default function Layout() {
  const { t } = useTranslation();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const withSidebar = location.pathname.startsWith('/learn') || location.pathname.startsWith('/playground');

  // Close the drawer and return to the top whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    // The drawer is lg:hidden – if the window grows past lg while it is open, close it so the
    // body scroll lock below is released (otherwise the page can no longer scroll).
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onWide = () => desktop.matches && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onWide);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onWide);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((o) => !o)} />

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="fixed inset-x-0 top-16 bottom-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              id="mobile-drawer"
              className="fixed top-16 bottom-0 left-0 z-50 w-[86vw] max-w-sm overflow-y-auto border-r border-line bg-bg p-4 lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.22 }}
              aria-label={t('nav.menu')}
            >
              <nav aria-label={t('nav.mainNav')} className="mb-4">
                <ul className="grid grid-cols-2 gap-1.5">
                  {NAV_LINKS.map((link) => (
                    <li key={link.key}>
                      <NavLink
                        to={link.to}
                        end={link.end}
                        className={({ isActive }) =>
                          `flex min-h-11 items-center justify-center rounded-xl border px-3 text-sm font-medium ${
                            isActive ? 'border-brand/40 bg-brand/10 text-brand' : 'border-line bg-surface text-ink'
                          }`
                        }
                      >
                        {t(`nav.${link.key}`)}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
              <Sidebar onNavigate={() => setMenuOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-3 py-5 sm:px-5 sm:py-8">
        {withSidebar && (
          <aside className="sticky top-24 hidden h-[calc(100dvh-7rem)] w-64 shrink-0 overflow-y-auto pr-1 lg:block" aria-label={t('sidebar.modules')}>
            <Sidebar />
          </aside>
        )}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <Footer />
    </div>
  );
}
