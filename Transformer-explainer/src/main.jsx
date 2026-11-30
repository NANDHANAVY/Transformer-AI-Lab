import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './i18n.js';
import './styles/global.css';
import App from './App.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { TransformerProvider } from './context/TransformerContext.jsx';
import { BootLoader } from './components/ui/PageLoader.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ThemeProvider>
        {/* Suspense waits for the first translation bundle to load. */}
        <Suspense fallback={<BootLoader />}>
          <LanguageProvider>
            <TransformerProvider>
              <App />
            </TransformerProvider>
          </LanguageProvider>
        </Suspense>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
);
