import { Browser } from '@capacitor/browser';
import { isNativeAndroidShell } from './apiClient';
import { triggerHaptic } from './appFeedback';

let nativeWindowOpenRef: typeof window.open | null = null;
let interceptorInstalled = false;

function isExternalHttpUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (typeof window !== 'undefined') {
      const sameOrigin = parsed.origin === window.location.origin;
      const isLocalCap = parsed.hostname === 'localhost' && window.location.hostname === 'localhost';
      return !sameOrigin && !isLocalCap;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens an external web link in a genuine Chrome Custom Tab when inside the native
 * Android APK shell so external portals never load inside the SAARTHI app WebView,
 * and falls back cleanly to a new browser tab on web.
 */
export async function openExternalUrl(rawUrl: string): Promise<void> {
  if (!rawUrl || typeof window === 'undefined') return;
  const url = rawUrl.trim();
  const isHttp = /^https?:\/\//i.test(url);

  if (isNativeAndroidShell() && isHttp) {
    try {
      await Browser.open({
        url,
        presentationStyle: 'fullscreen',
        toolbarColor: '#0B1F3A',
      });
      return;
    } catch {
      // Fallback below if Chrome Custom Tabs unavailable on device
    }
  }

  const opener = nativeWindowOpenRef || window.open.bind(window);
  try {
    opener(url, '_blank', 'noopener,noreferrer');
  } catch {
    if (!isHttp) {
      window.location.href = url;
    }
  }
}

export async function closeExternalBrowser(): Promise<void> {
  if (!isNativeAndroidShell()) return;
  try {
    await Browser.close();
  } catch {
    // Non-fatal if already closed
  }
}

/**
 * Installs document-level capture click interception and window.open interception
 * inside the Capacitor Android APK so every external <a href="https://..."> link
 * launches cleanly in Chrome Custom Tabs with subtle tactile feedback.
 */
export function installExternalLinkInterceptor(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || interceptorInstalled) {
    return;
  }
  interceptorInstalled = true;

  if (!nativeWindowOpenRef) {
    nativeWindowOpenRef = window.open.bind(window);
  }

  if (!isNativeAndroidShell()) {
    return;
  }

  document.addEventListener(
    'click',
    (event) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href') || '';
      if (!href || href.startsWith('#')) return;

      // Allow tel:, mailto:, sms: to pass directly to OS dialer/mailer
      if (/^(tel|mailto|sms):/i.test(href)) {
        return;
      }

      if (isExternalHttpUrl(anchor.href || href) || anchor.target === '_blank') {
        const resolved = anchor.href || href;
        if (/^https?:\/\//i.test(resolved)) {
          event.preventDefault();
          event.stopPropagation();
          triggerHaptic('light');
          void openExternalUrl(resolved);
        }
      }
    },
    true
  );

  try {
    window.open = ((url?: string | URL, target?: string, features?: string) => {
      const strUrl = url ? String(url) : '';
      if (strUrl && /^https?:\/\//i.test(strUrl) && isExternalHttpUrl(strUrl)) {
        void openExternalUrl(strUrl);
        return null;
      }
      return nativeWindowOpenRef ? nativeWindowOpenRef(url, target, features) : null;
    }) as typeof window.open;
  } catch {
    // Ignore read-only window.open implementations
  }
}
