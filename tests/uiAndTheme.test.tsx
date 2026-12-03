// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { IDBFactory } from 'fake-indexeddb';

vi.mock('@capacitor/browser', () => ({
  Browser: {
    open: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  },
}));

import { ThemeProvider, useTheme } from '../src/context/ThemeContext';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import { GlobalTimeProvider } from '../src/context/GlobalTimeContext';
import { SyncAuthProvider } from '../src/context/SyncAuthContext';
import { SyncStatusBadge } from '../src/components/common/SyncStatusBadge';
import { ThemeModeSelector } from '../src/components/common/ThemeModeSelector';
import { MobileBottomNav } from '../src/components/layout/MobileBottomNav';
import { DesktopSidebar } from '../src/components/layout/DesktopSidebar';
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
} from '../src/components/ui';
import { EditorialHomeView } from '../src/components/home/EditorialHomeView';
import { SajiloKeeperTab } from '../src/components/sajilo/SajiloKeeperTab';
import { SupportProjectView } from '../src/components/public/SupportProjectView';
import {
  setIndexedDbFactoryForTests,
  resetOfflineDbMemoryForTests,
  offlineDb,
} from '../src/services/offlineDb';

const ThemeHarness: React.FC = () => {
  const { resolvedTheme, themePreference, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="resolved-theme">{resolvedTheme}</span>
      <span data-testid="pref-theme">{themePreference}</span>
      <button onClick={toggleTheme}>Toggle Theme</button>
      <ThemeModeSelector />
    </div>
  );
};

const LanguageHarness: React.FC = () => {
  const { lang, toggleLang, t } = useLanguage();
  return (
    <div>
      <span data-testid="current-lang">{lang}</span>
      <span data-testid="home-label">{t.nav.home}</span>
      <button onClick={toggleLang}>Switch Language</button>
    </div>
  );
};

describe('SAARTHI UI, Design System, Zero-Mock & Expiry Tracker Tests', () => {
  beforeEach(async () => {
    setIndexedDbFactoryForTests(new IDBFactory());
    resetOfflineDbMemoryForTests();
    await offlineDb.clearAll();
    window.localStorage.clear();

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    global.fetch = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/time')) {
        return new Response(
          JSON.stringify({ unixTimestampSec: Math.floor(Date.now() / 1000) }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ data: null }), { status: 200 });
    }) as any;
  });

  it('persists Light, Dark, and System theme preferences on <html> and localStorage', () => {
    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>
    );

    const status = screen.getByTestId('resolved-theme');
    const pref = screen.getByTestId('pref-theme');
    expect(status).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByText('Toggle Theme'));
    expect(status).toHaveTextContent('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(window.localStorage.getItem('saarthi_theme_preference_v2')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: /^System$/i }));
    expect(pref).toHaveTextContent('system');
    expect(window.localStorage.getItem('saarthi_theme_preference_v2')).toBe('system');
  });

  it('switches and persists English and Nepali translations via LanguageProvider', () => {
    render(
      <LanguageProvider>
        <LanguageHarness />
      </LanguageProvider>
    );

    expect(screen.getByTestId('current-lang')).toHaveTextContent('en');
    expect(screen.getByTestId('home-label')).toHaveTextContent('Home');

    fireEvent.click(screen.getByText('Switch Language'));
    expect(screen.getByTestId('current-lang')).toHaveTextContent('ne');
    expect(screen.getByTestId('home-label')).toHaveTextContent('गृहपृष्ठ');
    expect(document.documentElement.lang).toBe('ne');
    expect(window.localStorage.getItem('saarthi_lang_preference_v2')).toBe('ne');
  });

  it('renders all 6 sync status states clearly in SyncStatusBadge', () => {
    const cases: Array<{ status: any; expected: RegExp }> = [
      { status: 'synced', expected: /Synced/ },
      { status: 'syncing', expected: /Syncing/ },
      { status: 'offline', expected: /Offline/ },
      { status: 'pending', expected: /Pending changes \(2\)/ },
      { status: 'failed', expected: /Sync failed/ },
      { status: 'conflict', expected: /Conflict detected \(1\)/ },
    ];

    for (const c of cases) {
      const { unmount } = render(
        <SyncStatusBadge status={c.status} pendingCount={2} conflictCount={1} />
      );
      expect(screen.getByRole('button')).toHaveTextContent(c.expected);
      unmount();
    }
  });

  it('renders MobileBottomNav with 5 top-level destinations (Home, Services, Finance, Calendar, Account) and routes clicks', () => {
    const onSelectTab = vi.fn();
    const onOpenAccount = vi.fn();
    render(
      <MobileBottomNav
        activeTab="nepse"
        currentLang="en"
        isLoggedIn={false}
        onSelectTab={onSelectTab}
        onOpenAccount={onOpenAccount}
      />
    );

    const financeBtn = screen.getByRole('button', { name: /Finance/i });
    expect(financeBtn).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByRole('button', { name: /Services/i }));
    expect(onSelectTab).toHaveBeenCalledWith('services');

    fireEvent.click(screen.getByRole('button', { name: /Calendar/i }));
    expect(onSelectTab).toHaveBeenCalledWith('calendar');

    fireEvent.click(screen.getByRole('button', { name: /Account/i }));
    expect(onOpenAccount).toHaveBeenCalledTimes(1);
  });

  it('renders collapsible DesktopSidebar with unified navigation and persists collapse state', () => {
    const onSelectTab = vi.fn();
    const onOpenAccount = vi.fn();
    render(
      <ThemeProvider>
        <LanguageProvider>
          <DesktopSidebar
            activeTab="calendar"
            currentLang="en"
            onToggleLang={vi.fn()}
            onSelectTab={onSelectTab}
            onOpenAccount={onOpenAccount}
            isLoggedIn={false}
          />
        </LanguageProvider>
      </ThemeProvider>
    );

    const sidebar = screen.getByLabelText('Desktop Navigation Sidebar');
    expect(sidebar).toHaveAttribute('data-collapsed', 'false');
    expect(screen.getByRole('button', { name: /Calendar/i })).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByRole('button', { name: /Collapse sidebar/i }));
    expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    expect(window.localStorage.getItem('saarthi_sidebar_collapsed_v2')).toBe('true');

    fireEvent.click(screen.getByTitle('Services'));
    expect(onSelectTab).toHaveBeenCalledWith('services');
  });

  it('renders Phase 1 UI primitives (Button, Card, Input, Badge, Dialog, Loading/Empty/Error states)', () => {
    const onRetry = vi.fn();
    const onClose = vi.fn();
    render(
      <div>
        <Card>
          <Badge dot variant="positive">
            Synced
          </Badge>
          <Input label="Reminder Title" placeholder="Enter title" />
          <Button variant="primary">Submit</Button>
        </Card>
        <LoadingState title="Fetching records" />
        <EmptyState title="No Reminders Yet" description="Nothing saved yet" />
        <ErrorState title="Connection Lost" onRetry={onRetry} />
        <Dialog isOpen title="Account Overview" onClose={onClose}>
          <p>Session active</p>
        </Dialog>
      </div>
    );

    expect(screen.getByLabelText('Reminder Title')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Fetching records' })).toBeInTheDocument();
    expect(screen.getByText('No Reminders Yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close dialog/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('displays "Official data is currently unavailable." instead of fake numbers when live feeds are absent', async () => {
    render(
      <GlobalTimeProvider>
        <SyncAuthProvider>
          <EditorialHomeView currentLang="en" onNavigateTab={vi.fn()} />
        </SyncAuthProvider>
      </GlobalTimeProvider>
    );

    await waitFor(() => {
      const unavailables = screen.getAllByText('Official data is currently unavailable.');
      expect(unavailables.length).toBeGreaterThanOrEqual(3);
    });

    // Never display previously hardcoded fake metrics
    expect(screen.queryByText(/192,500/)).not.toBeInTheDocument();
    expect(screen.queryByText(/2,748\.15/)).not.toBeInTheDocument();
  });

  it('allows adding an expiry reminder inside SajiloKeeperTab with zero document or Nagarik ID fields', async () => {
    const { container } = render(
      <ThemeProvider>
        <SyncAuthProvider>
          <SajiloKeeperTab currentLang="en" devanagariNumerals={false} />
        </SyncAuthProvider>
      </ThemeProvider>
    );

    expect(screen.getByText('No Documents Stored')).toBeInTheDocument();
    expect(screen.queryByText(/27-01-76-04120/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Add Reminder/i }));

    expect(screen.queryByText(/Nagarik ID/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Doc Number/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Citizenship/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/e\.g\. Bike Bluebook Renewal or Health Insurance/i), {
      target: { value: 'Bike Bluebook Renewal' },
    });
    const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2027-05-15' } });
    fireEvent.change(screen.getByPlaceholderText(/Enter any details you want to track/i), {
      target: { value: 'Bagmati transport office' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Reminder/i }));

    await waitFor(() => {
      expect(screen.getByText('Bike Bluebook Renewal')).toBeInTheDocument();
      expect(screen.getByText('Bagmati transport office')).toBeInTheDocument();
    });
  });

  it('keeps Donation section compliant with Rule 8 ("Payment details have not yet been configured.") when unpublished and shows verified owner details when published', () => {
    window.localStorage.setItem(
      'saarthi_donation_config_v2',
      JSON.stringify({ isPublished: false })
    );
    const { unmount } = render(
      <SupportProjectView currentLang="en" theme="light" onNavigateTab={vi.fn()} />
    );
    expect(screen.getByText('Payment details have not yet been configured.')).toBeInTheDocument();
    unmount();

    window.localStorage.removeItem('saarthi_donation_config_v2');
    render(<SupportProjectView currentLang="en" theme="light" onNavigateTab={vi.fn()} />);
    expect(screen.getAllByText(/Nabil Bank/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('09810017569896')).toBeInTheDocument();
  });

  it('renders native App-First Home Launcher when inside Android APK shell instead of web marketing hero', async () => {
    const apiClient = await import('../src/utils/apiClient');
    const spy = vi.spyOn(apiClient, 'isNativeAndroidShell').mockReturnValue(true);

    try {
      render(
        <GlobalTimeProvider>
          <SyncAuthProvider>
            <EditorialHomeView currentLang="en" onNavigateTab={vi.fn()} onOpenSearch={vi.fn()} />
          </SyncAuthProvider>
        </GlobalTimeProvider>
      );

      expect(screen.getByText('Quick App Services')).toBeInTheDocument();
      expect(screen.getAllByText('Expiry Tracker & Reminders').length).toBeGreaterThanOrEqual(1);
      expect(
        screen.queryByText(/One unified account across Website, PWA, and Android APK/i)
      ).not.toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });

  it('shows ready-to-install 1-tap prompt and launches cached installer without re-downloading when APK is pre-downloaded', async () => {
    const { AppUpdateChecker } = await import('../src/components/common/AppUpdateChecker');
    const { liveSyncEngine } = await import('../src/utils/liveSyncEngine');

    const installDownloadedApk = vi.fn().mockResolvedValue({
      started: true,
      needsPermission: false,
      signatureMatches: true,
    });
    const downloadAndInstallApk = vi.fn();

    const availSpy = vi.spyOn(liveSyncEngine, 'isNativeUpdaterAvailable').mockReturnValue(true);
    const pluginSpy = vi.spyOn(liveSyncEngine, 'getNativeUpdaterPlugin').mockReturnValue({
      getAppBuildInfo: vi.fn().mockResolvedValue({ versionCode: 10030 }),
      getPendingUpdateStatus: vi.fn().mockResolvedValue({
        hasDownloadedApk: true,
        isNewerThanInstalled: true,
        signatureMatches: true,
        canInstallPackages: true,
        versionCode: 10035,
        buildNumber: 35,
        fileSize: 6_250_000,
      }),
      clearCachedUpdate: vi.fn().mockResolvedValue({ cleared: true }),
      requestInstallPermission: vi.fn().mockResolvedValue({ opened: true }),
      installDownloadedApk,
      setSystemBarsTheme: vi.fn().mockResolvedValue({ updated: true }),
      downloadAndInstallApk,
      addListener: vi.fn().mockResolvedValue({ remove: vi.fn() }),
    });
    const mockSnap = {
      isNativeApk: true,
      apiBaseUrl: 'https://saarthi.dpdns.org',
      connected: true,
      latencyMs: 25,
      serverTimeIso: '2026-11-26T08:00:00.000Z',
      adDate: '2026-11-26',
      bsDate: '2083-08-10',
      dataRevision: 'v1.0.0-35',
      installedVersion: '1.0.0',
      installedBuildNumber: 30,
      installedCommitShort: '74bf43b',
      latestRelease: {
        buildNumber: 35,
        commitSha: 'abc1234',
        tagName: 'v1.0.0-android',
        releaseName: 'SAARTHI v1.0.0',
        publishedAt: '2026-11-26T08:00:00.000Z',
        apkDownloadUrl: 'https://github.com/sdxbyte/saarthi/releases/latest/download/saarthi-latest.apk',
        apkSizeBytes: 6_250_000,
        releaseNotes: '',
      },
      pendingApkUpdate: {
        hasDownloadedApk: true,
        isNewerThanInstalled: true,
        signatureMatches: true,
        canInstallPackages: true,
        versionCode: 10035,
        buildNumber: 35,
        fileSize: 6_250_000,
      },
      updateAvailable: true,
      autoUpdateEnabled: true,
      lastCheckedAt: '2026-11-26T08:00:00.000Z',
      checking: false,
      error: null,
    };

    const startSpy = vi.spyOn(liveSyncEngine, 'start').mockImplementation(() => {});
    const refreshSpy = vi
      .spyOn(liveSyncEngine, 'refreshPendingStatus')
      .mockResolvedValue(mockSnap.pendingApkUpdate);
    const subSpy = vi.spyOn(liveSyncEngine, 'subscribe').mockImplementation((cb) => {
      cb(mockSnap);
      return () => {};
    });
    const snapSpy = vi.spyOn(liveSyncEngine, 'getSnapshot').mockReturnValue(mockSnap);

    try {
      render(<AppUpdateChecker />);
      expect(screen.getByText(/App Update Ready/i)).toBeInTheDocument();
      expect(screen.queryByText(/GitHub/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Live Server Endpoint/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/abc1234/i)).not.toBeInTheDocument();

      const installBtn = screen.getByRole('button', { name: /Install Update/i });
      fireEvent.click(installBtn);

      await waitFor(() => {
        expect(installDownloadedApk).toHaveBeenCalledTimes(1);
      });
      expect(downloadAndInstallApk).not.toHaveBeenCalled();
    } finally {
      availSpy.mockRestore();
      pluginSpy.mockRestore();
      startSpy.mockRestore();
      refreshSpy.mockRestore();
      subSpy.mockRestore();
      snapSpy.mockRestore();
    }
  });

  it('opens external URLs in Chrome Custom Tabs inside APK and via window.open on web', async () => {
    const apiClient = await import('../src/utils/apiClient');
    const capBrowser = await import('@capacitor/browser');
    const externalLinks = await import('../src/utils/externalLinks');

    vi.mocked(capBrowser.Browser.open).mockClear();
    const windowOpenSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const nativeSpy = vi.spyOn(apiClient, 'isNativeAndroidShell');

    try {
      nativeSpy.mockReturnValue(true);
      await externalLinks.openExternalUrl('https://nrb.org.np/forex');
      expect(capBrowser.Browser.open).toHaveBeenCalledWith({
        url: 'https://nrb.org.np/forex',
        presentationStyle: 'fullscreen',
        toolbarColor: '#0B1F3A',
      });

      nativeSpy.mockReturnValue(false);
      await externalLinks.openExternalUrl('https://nrb.org.np/forex');
      expect(windowOpenSpy).toHaveBeenCalledWith('https://nrb.org.np/forex', '_blank', 'noopener,noreferrer');
    } finally {
      nativeSpy.mockRestore();
      windowOpenSpy.mockRestore();
    }
  });

  it('mounts full unmocked App with real Firebase, GlobalTimeProvider, and ErrorBoundary without crashing', async () => {
    const { default: RootApp } = await import('../src/App');
    const { ErrorBoundary } = await import('../src/components/common/ErrorBoundary');

    const consoleErrors: string[] = [];
    const errSpy = vi.spyOn(console, 'error').mockImplementation((...args: any[]) => {
      consoleErrors.push(args.map((a) => String(a)).join(' '));
    });

    try {
      render(
        <ErrorBoundary>
          <GlobalTimeProvider>
            <RootApp />
          </GlobalTimeProvider>
        </ErrorBoundary>
      );

      await waitFor(
        () => {
          expect(screen.queryByText(/Something went wrong/i)).not.toBeInTheDocument();
          expect(screen.getAllByText(/SAARTHI/i).length).toBeGreaterThanOrEqual(1);
          expect(
            screen.getByText(/Official Market & Rate Snapshot|Quick App Services/i)
          ).toBeInTheDocument();
        },
        { timeout: 6000 }
      );

      // Verify ErrorBoundary did not trigger
      expect(screen.queryByText(/An unforeseen error occurred/i)).not.toBeInTheDocument();
      const fatalErrors = consoleErrors.filter((msg) =>
        /Uncaught error in SAARTHI|RangeError|ReferenceError|TypeError/i.test(msg)
      );
      expect(fatalErrors).toEqual([]);
    } finally {
      errSpy.mockRestore();
    }
  });

  it('detects stale module MIME errors in ErrorBoundary and displays update-ready recovery state', async () => {
    const { ErrorBoundary, isStaleChunkError } = await import('../src/components/common/ErrorBoundary');

    expect(
      isStaleChunkError(
        new TypeError(
          "'text/html' is not a valid JavaScript MIME type for module script 'https://saarthi.dpdns.org/assets/AppUpdateChecker-fH_A7vwu.js'."
        )
      )
    ).toBe(true);
    expect(isStaleChunkError(new Error('Normal application error'))).toBe(false);

    // Pre-seed reload guard so test does not trigger window.location.reload()
    window.sessionStorage.setItem('saarthi_chunk_reload_v2', '1');
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const ThrowMimeError = () => {
      throw new TypeError(
        "'text/html' is not a valid JavaScript MIME type for module script 'https://saarthi.dpdns.org/assets/AppUpdateChecker-fH_A7vwu.js'."
      );
    };

    try {
      render(
        <ErrorBoundary>
          <ThrowMimeError />
        </ErrorBoundary>
      );

      expect(screen.getByText('App update ready')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Reload App/i })).toBeInTheDocument();
    } finally {
      window.sessionStorage.removeItem('saarthi_chunk_reload_v2');
      errSpy.mockRestore();
    }
  });
});
