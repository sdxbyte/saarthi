import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { GlobalTimeProvider } from './context/GlobalTimeContext.tsx';
import { installUniversalApiFetch, isNativeAndroidShell } from './utils/apiClient.ts';
import { installExternalLinkInterceptor } from './utils/externalLinks.ts';
import './index.css';

installUniversalApiFetch();
installExternalLinkInterceptor();

if (typeof window !== 'undefined') {
  // Recover cleanly once if a returning user hits an outdated lazy-loaded chunk after a new deploy
  const recoverFromStaleChunk = () => {
    try {
      const key = 'saarthi_chunk_reload_v2';
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, String(Date.now()));
        if (typeof window.caches !== 'undefined') {
          void window.caches
            .keys()
            .then((names) => Promise.all(names.map((n) => window.caches.delete(n))))
            .catch(() => {})
            .finally(() => {
              window.location.reload();
            });
          return;
        }
        window.location.reload();
      }
    } catch {
      // Ignore storage restrictions
    }
  };

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    recoverFromStaleChunk();
  });

  if (!isNativeAndroidShell() && 'serviceWorker' in navigator) {
    if (import.meta.env.PROD) {
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            void registration.update().catch(() => {});
          }
        },
        onOfflineReady() {
          // Offline cache ready
        },
      });
    } else {
      // Clean up any leftover dev service worker so AI Studio / local dev preview never gets intercepted
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          for (const reg of regs) {
            if (reg.active?.scriptURL.includes('dev-sw') || reg.installing?.scriptURL.includes('dev-sw')) {
              void reg.unregister();
            }
          }
        })
        .catch(() => {});
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <GlobalTimeProvider>
        <App />
      </GlobalTimeProvider>
    </ErrorBoundary>
  </StrictMode>,
);
