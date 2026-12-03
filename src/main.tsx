import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary, clearAppCachesAndReload, isStaleChunkError } from './components/common/ErrorBoundary.tsx';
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
        void clearAppCachesAndReload();
      }
    } catch {
      // Ignore storage restrictions
    }
  };

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    recoverFromStaleChunk();
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isStaleChunkError(event.reason)) {
      event.preventDefault();
      recoverFromStaleChunk();
    }
  });

  window.addEventListener(
    'error',
    (event) => {
      const target = event.target as HTMLElement | null;
      if (target && target.tagName === 'SCRIPT') {
        const src = (target as HTMLScriptElement).src || '';
        if (src.includes('/assets/')) {
          recoverFromStaleChunk();
          return;
        }
      }
      if (isStaleChunkError((event as ErrorEvent).error || (event as ErrorEvent).message)) {
        recoverFromStaleChunk();
      }
    },
    true
  );

  if (!isNativeAndroidShell() && 'serviceWorker' in navigator) {
    if (import.meta.env.PROD) {
      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            void registration.update().catch(() => {});
            document.addEventListener('visibilitychange', () => {
              if (document.visibilityState === 'visible') {
                void registration.update().catch(() => {});
              }
            });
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
