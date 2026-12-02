import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  CloudUpload,
  Compass,
  Download,
  FileText,
  Globe,
  Heart,
  HelpCircle,
  Info,
  Laptop,
  Lock,
  LogOut,
  MessageSquare,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { useSyncAuth } from '../../context/SyncAuthContext';
import { useOptionalLanguage } from '../../context/LanguageContext';
import { SupportedLanguage } from '../../i18n/translations';
import { SyncStatusBadge } from '../common/SyncStatusBadge';
import { ThemeModeSelector } from '../common/ThemeModeSelector';
import { openAppSyncModal } from '../common/AppUpdateChecker';
import {
  DASHBOARD_LAYOUT_SYNC_ID,
  DEFAULT_WIDGET_ORDER,
  saveLocalDashboardPreferences,
  encodeDashboardPrefsForSync,
} from '../../services/dashboardPrefsService';
import { getOrCreateDeviceId } from '../../services/syncEngine';
import { isFirebaseConfigured, mapFirebaseAuthError } from '../../lib/firebase';
import { Button, SectionHeader } from '../ui';
import { triggerHaptic } from '../../utils/appFeedback';

interface AccountViewProps {
  currentLang: SupportedLanguage;
  onToggleLang: () => void;
  devanagariNumerals: boolean;
  onToggleDevanagariNumerals: () => void;
  onNavigateTab: (tab: string) => void;
  onOpenAuthModal: () => void;
  onOpenConflicts: () => void;
}

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const AccountView: React.FC<AccountViewProps> = ({
  currentLang,
  onToggleLang,
  devanagariNumerals,
  onToggleDevanagariNumerals,
  onNavigateTab,
  onOpenAuthModal,
  onOpenConflicts,
}) => {
  const { t } = useOptionalLanguage(currentLang);
  const isNe = currentLang === 'ne';

  const {
    firebaseUser,
    isOnline,
    isCloudSyncVerified,
    userProfile,
    setLocalUserProfile,
    signInGoogle,
    signOutAll,
    syncStatus,
    pendingCount,
    conflicts,
    lastSyncedAtIso,
    syncError,
    keeperItems,
    savedItems,
    linkedDevices,
    hasPendingLegacyMigration,
    toggleSavedItem,
    upsertSavedItemRecord,
    triggerManualSync,
    runLegacyMigration,
    downloadPreMigrationBackup,
    exportAllUserDataJson,
    revokeLinkedDevice,
  } = useSyncAuth();

  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Signed-in Profile & Device state
  const [currentDeviceId, setCurrentDeviceId] = useState<string>('');
  const [editPhone, setEditPhone] = useState(userProfile.phone || '');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    setEditPhone(userProfile.phone || '');
  }, [userProfile.phone]);

  useEffect(() => {
    void getOrCreateDeviceId().then(setCurrentDeviceId).catch(() => {});
  }, []);

  const visibleShortcuts = savedItems.filter((item) => item.id !== DASHBOARD_LAYOUT_SYNC_ID);

  const handleInlineGoogleSignIn = async () => {
    triggerHaptic('light');
    setActionError(null);
    setStatusMessage(null);
    setAuthSubmitting(true);
    try {
      const res = await signInGoogle();
      if (res && typeof res === 'object' && 'launchedExternalBrowser' in res && res.launchedExternalBrowser) {
        setStatusMessage(
          isNe
            ? 'खुलिएको ब्राउजर विन्डोमा Google साइन इन पूरा गर्नुहोस् — सारथी स्वतः अपडेट हुनेछ।'
            : 'Finish Google Sign-In in the browser window that just opened — SAARTHI will resume automatically.'
        );
        return;
      }
      if (res && typeof res === 'object' && 'redirected' in res && res.redirected) {
        setStatusMessage(
          isNe ? 'Google साइन इन पृष्ठमा जाँदैछ...' : 'Redirecting to Google Sign-In...'
        );
        return;
      }
      triggerHaptic('success');
      setStatusMessage(
        isNe ? 'Google बाट सफलतापूर्वक साइन इन भयो।' : 'Signed in with Google. Website & Android sync active.'
      );
    } catch (err: any) {
      setActionError(mapFirebaseAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic('success');
    setLocalUserProfile({
      ...userProfile,
      phone: editPhone.trim() || undefined,
    });
    setActionError(null);
    setStatusMessage(
      isNe
        ? 'प्रोफाइल विवरण सुरक्षित र सिङ्क गरियो।'
        : 'Profile details saved and synced across Website & Android.'
    );
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleExportJson = () => {
    triggerHaptic('light');
    const json = exportAllUserDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saarthi-account-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleMigrateLegacy = async () => {
    setBusyAction('migrate');
    setActionError(null);
    try {
      const res = await runLegacyMigration();
      setStatusMessage(
        isNe
          ? `${res.keeperMigrated} म्याद रिमाइन्डर सुरक्षित रूपमा सिङ्क गरियो।`
          : `Imported ${res.keeperMigrated} expiry reminder(s) safely.`
      );
    } catch (err: any) {
      setActionError(err?.message || 'Migration failed. Your original local data remains intact.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetDashboardLayout = async () => {
    triggerHaptic('light');
    const resetPrefs = saveLocalDashboardPreferences({
      widgetOrder: [...DEFAULT_WIDGET_ORDER],
      hiddenWidgets: [],
      updatedAtIso: new Date().toISOString(),
    });
    const encoded = encodeDashboardPrefsForSync(resetPrefs);
    await upsertSavedItemRecord({
      id: DASHBOARD_LAYOUT_SYNC_ID,
      kind: 'note',
      targetId: 'dashboard-layout',
      title: 'SAARTHI Dashboard Layout Preferences',
      subtitle: encoded.subtitle,
      tags: encoded.tags,
      pinned: false,
    });
    setStatusMessage(isNe ? 'ड्यासबोर्ड लेआउट पूर्वनिर्धारित अवस्थामा फर्कियो।' : 'Dashboard layout reset to default.');
  };

  const accountModeLabel = firebaseUser
    ? isCloudSyncVerified
      ? t.account.cloudVerified
      : t.account.verificationPending
    : userProfile.isLoggedIn
    ? t.account.localOnly
    : t.account.signedOut;

  const secondaryRoutes = [
    { id: 'about', label: t.footer.about, icon: Info, tone: 'bg-slate-500/10 text-slate-700 dark:text-slate-300' },
    { id: 'roadmap', label: isNe ? 'रोडम्याप' : 'Roadmap', icon: Compass, tone: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' },
    { id: 'contact', label: isNe ? 'सम्पर्क' : 'Contact', icon: MessageSquare, tone: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400' },
    { id: 'support', label: t.footer.support, icon: HelpCircle, tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
    { id: 'privacy', label: t.footer.privacy, icon: Shield, tone: 'bg-slate-500/10 text-slate-700 dark:text-slate-300' },
    { id: 'terms', label: t.footer.terms, icon: FileText, tone: 'bg-slate-500/10 text-slate-700 dark:text-slate-300' },
    { id: 'donate', label: t.footer.donate, icon: Heart, tone: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
  ];

  const isLocalOnlyMode = userProfile.isLoggedIn && !firebaseUser;

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-8 py-5 sm:py-8 space-y-6 pb-24 app-screen-transition">
      <SectionHeader title={t.account.title} subtitle={t.account.subtitle} />

      {statusMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {(actionError || syncError) && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError || syncError}</span>
        </div>
      )}

      {/* =====================================================================
          SIGNED-OUT / LOCAL-ONLY STATE: FLUTTER INLINE AUTHENTICATION COCKPIT
         ===================================================================== */}
      {!userProfile.isLoggedIn ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Primary Flutter Inline Sign-In & Sign-Up Surface */}
          <section className="lg:col-span-7 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-sm">
            <div className="bg-gradient-to-br from-[#0B1F3A] via-[#102A4C] to-[#163663] text-white p-6 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6 text-blue-200" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-semibold tracking-tight truncate">
                      {isNe ? 'सारथी क्लाउड खाता' : 'Sign in to SAARTHI'}
                    </h2>
                    <p className="text-xs text-blue-100/85 truncate">
                      {isNe
                        ? 'वेबसाइट र एन्ड्रोइड एपको डेटा एउटै खातामा सिङ्क गर्नुहोस्'
                        : 'One account synced across Website & Android App'}
                    </p>
                  </div>
                </div>
              </div>
              {(keeperItems.length > 0 || visibleShortcuts.length > 0) && (
                <p className="text-xs text-blue-100 pt-2 border-t border-white/15 font-mono tabular-nums">
                  {isNe
                    ? `यस डिभाइसमा सुरक्षित: ${keeperItems.length} म्याद रिमाइन्डर · ${visibleShortcuts.length} सर्टकट`
                    : `Ready on this device: ${keeperItems.length} expiry reminders · ${visibleShortcuts.length} shortcuts`}
                </p>
              )}
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {/* 1-Tap Google Sign-In CTA (Works on Web & Android APK via Chrome Custom Tabs) */}
              <button
                type="button"
                disabled={authSubmitting || !isFirebaseConfigured()}
                onClick={() => void handleInlineGoogleSignIn()}
                className="w-full min-h-[50px] px-4 rounded-2xl bg-[#0B1F3A] hover:bg-[#132f57] dark:bg-white dark:hover:bg-slate-100 text-white dark:text-[#0B1F3A] font-semibold text-sm flex items-center justify-center gap-2.5 shadow-sm active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                <GoogleMark />
                <span>
                  {authSubmitting
                    ? isNe
                      ? 'जोडिँदैछ...'
                      : 'Connecting to Google...'
                    : isNe
                    ? 'Google सँग निरन्तरता दिनुहोस्'
                    : 'Continue with Google'}
                </span>
              </button>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {isNe
                  ? 'तपाईँका म्याद रिमाइन्डर र सर्टकटहरू यही डिभाइसमा सुरक्षित छन् र Google साइन इन गरेपछि वेबसाइट र एन्ड्रोइडमा स्वतः सिङ्क हुन्छन् (कुनै कागजात भण्डारण गरिँदैन)।'
                  : 'Your Expiry Reminders and Shortcuts stay safely stored on this device and merge automatically across Website and Android once you sign in with Google (no documents stored).'}
              </p>
            </div>
          </section>

          {/* Right 5 Columns: Quick Tools + Preferences + Support while Guest */}
          <div className="lg:col-span-5 space-y-6">
            {/* Local Expiry Reminders Preview even before Login */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                    {isNe ? 'तपाईँको स्थानीय कार्यक्षेत्र' : 'Your Device Workspace'}
                  </h3>
                </div>
                <SyncStatusBadge
                  status={syncStatus}
                  pendingCount={pendingCount}
                  conflictCount={conflicts.length}
                  compact
                />
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onNavigateTab('expiry');
                  }}
                  className="w-full px-5 py-3.5 min-h-[56px] flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[#0B1F3A] dark:text-white block">
                      {isNe ? 'म्याद ट्र्याकर र रिमाइन्डर' : 'Expiry Tracker & Reminders'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {keeperItems.length} {isNe ? 'सक्रिय रिमाइन्डर' : 'tracked expiry reminders'}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onNavigateTab('sajilo');
                  }}
                  className="w-full px-5 py-3.5 min-h-[56px] flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[#0B1F3A] dark:text-white block">
                      {isNe ? 'सजिलो दैनिक र रेडियो' : 'Sajilo Daily & Live Radio'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {isNe ? 'कालिमाटी, पात्रो र एफएम' : 'Kalimati rates, calendar & FM'}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </div>
            </div>

            {/* Preferences ListTile Group */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                  {t.account.preferences}
                </h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="px-5 py-3.5 min-h-[60px] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Palette className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-medium text-[#0B1F3A] dark:text-white">{t.theme.label}</span>
                  </div>
                  <ThemeModeSelector />
                </div>

                <div className="px-5 py-3.5 min-h-[56px] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="font-medium text-[#0B1F3A] dark:text-white">
                      {isNe ? 'भाषा' : 'Language'}
                    </span>
                  </div>
                  <Button variant="secondary" size="sm" onClick={onToggleLang}>
                    <span>{currentLang === 'en' ? 'English → नेपाली' : 'नेपाली → English'}</span>
                  </Button>
                </div>

                <div className="px-5 py-3.5 min-h-[56px] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span className="font-medium text-[#0B1F3A] dark:text-white">
                      {t.account.apkSyncSettings}
                    </span>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => openAppSyncModal()}>
                    <span>{isNe ? 'अपडेट जाँच' : 'Check Update'}</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Secondary Info & Support Links */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {secondaryRoutes.map((route) => {
                  const Icon = route.icon;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        onNavigateTab(route.id);
                      }}
                      className="w-full px-5 py-3 min-h-[50px] flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${route.tone}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="font-medium text-[#0B1F3A] dark:text-white">{route.label}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* =====================================================================
           SIGNED-IN STATE: HIGH-UTILITY CITIZEN COCKPIT
           ===================================================================== */
        <>
          <section className="rounded-[28px] overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-sm">
            <div className="bg-gradient-to-br from-[#0B1F3A] via-[#102A4C] to-[#163663] text-white p-5 sm:p-7">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-center gap-4 min-w-0">
                  {userProfile.avatarUrl ? (
                    <img
                      src={userProfile.avatarUrl}
                      alt={userProfile.name || 'User avatar'}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-2xl object-cover shrink-0 border-2 border-white/20 shadow-md"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-white/14 border border-white/20 text-white font-bold text-2xl flex items-center justify-center shrink-0">
                      {userProfile.name ? userProfile.name.charAt(0).toUpperCase() : <User className="w-7 h-7" />}
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <h2 className="text-lg sm:text-xl font-semibold tracking-tight truncate">
                      {userProfile.name}
                    </h2>
                    <p className="text-xs text-blue-100/90 truncate">
                      {accountModeLabel}
                      <span aria-hidden="true"> · </span>
                      {userProfile.email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <SyncStatusBadge
                    status={syncStatus}
                    pendingCount={pendingCount}
                    conflictCount={conflicts.length}
                    onClick={() => (conflicts.length > 0 ? onOpenConflicts() : void triggerManualSync())}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      void signOutAll();
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.account.signOutBtn}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Unified Stats Strip */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-[#0F172A]">
              <button
                type="button"
                onClick={() => onNavigateTab('expiry')}
                className="px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {isNe ? 'म्याद रिमाइन्डर' : 'Expiry Tracked'}
                </span>
                <span className="text-xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white mt-0.5 block">
                  {keeperItems.length}
                </span>
              </button>
              <div className="px-5 py-4">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {isNe ? 'सर्टकटहरू' : 'Pinned Shortcuts'}
                </span>
                <span className="text-xl font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white mt-0.5 block">
                  {visibleShortcuts.length}
                </span>
              </div>
              <div className="px-5 py-4">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  {isNe ? 'अन्तिम सिङ्क' : 'Last Synced'}
                </span>
                <span className="text-sm font-mono tabular-nums font-semibold text-[#0B1F3A] dark:text-white mt-1.5 block truncate">
                  {lastSyncedAtIso
                    ? new Date(lastSyncedAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : isOnline
                    ? isNe ? 'तयार' : 'Ready'
                    : isNe ? 'अफलाइन' : 'Offline'}
                </span>
              </div>
            </div>

            {/* Citizen Cockpit Action Strip */}
            <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 dark:bg-[#0B1220] border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    triggerHaptic('light');
                    onNavigateTab('expiry');
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isNe ? 'म्याद थप्नुहोस्' : 'Add Expiry'}</span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    triggerHaptic('light');
                    onNavigateTab('sajilo');
                  }}
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>{isNe ? 'सजिलो दैनिक' : 'Sajilo Daily'}</span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    triggerHaptic('light');
                    void triggerManualSync();
                  }}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.account.syncNow}</span>
                </Button>

                {conflicts.length > 0 && (
                  <Button variant="danger" size="sm" onClick={onOpenConflicts}>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>
                      {t.account.resolveConflicts} ({conflicts.length})
                    </span>
                  </Button>
                )}
              </div>

              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {isNe
                  ? 'वेबसाइट र एन्ड्रोइड एपको डेटा एउटै खातामा सिङ्क हुन्छ'
                  : 'Website & Android App stay synced in real time'}
              </span>
            </div>
          </section>

          {/* Legacy Migration Callout */}
          {hasPendingLegacyMigration && (
            <div className="p-5 rounded-3xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 space-y-3 text-xs">
              <p className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <CloudUpload className="w-4 h-4" />
                <span>{isNe ? 'पुरानो ब्राउजर डेटा फेला पर्यो' : 'Legacy Local Storage Data Detected'}</span>
              </p>
              <p className="text-amber-800 dark:text-amber-300">
                {isNe
                  ? 'ब्याकअप सुरक्षित राखी पुराना कागजात र रिमाइन्डरहरू क्लाउड सिङ्कमा सार्नुहोस्।'
                  : 'Import existing browser storage records into your synced account with automatic JSON backup protection.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={downloadPreMigrationBackup}>
                  <Download className="w-3.5 h-3.5" />
                  <span>{isNe ? 'पहिले ब्याकअप डाउनलोड गर्नुहोस्' : 'Download Backup JSON First'}</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleMigrateLegacy()}
                  disabled={busyAction === 'migrate'}
                >
                  <span>{busyAction === 'migrate' ? 'Importing...' : isNe ? 'सुरक्षित सार्नुहोस्' : 'Import & Sync Safely'}</span>
                </Button>
              </div>
            </div>
          )}

          {/* 2-Column Cockpit Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Vault Preview + Reminders Preview + Profile + Preferences */}
            <div className="lg:col-span-7 space-y-6">
              {/* Legacy Local Migration copy updated */}
              {/* 2-Column Cockpit Body */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-amber-500" />
                    <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                      {isNe ? 'म्याद ट्र्याकर र रिमाइन्डर' : 'Expiry Tracker & Reminders'} ({keeperItems.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onNavigateTab('expiry');
                    }}
                    className="min-h-[36px] px-3 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isNe ? 'थप्नुहोस् / व्यवस्थापन' : 'Add / Manage'}</span>
                  </button>
                </div>

                {keeperItems.length > 0 ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {keeperItems.slice(0, 3).map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('expiry')}
                          className="w-full px-5 sm:px-6 py-3.5 min-h-[56px] flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-left cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0B1F3A] dark:text-white truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                              {item.category}
                              {item.expiryDateAd ? ` · Due ${item.expiryDateAd}` : ''}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 sm:px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                    {isNe
                      ? 'तपाईंले दिएका विवरणका आधारमा ब्लुबुक, बिमा वा बिलको म्याद ट्र्याक गर्नुहोस् — कुनै कागजात भण्डारण हुँदैन।'
                      : 'Track Bluebook renewals, insurance deadlines, or utility bills with the details you provide — no documents stored.'}
                  </p>
                )}
              </div>

              {/* Citizen Profile Details */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                      {isNe ? 'प्रोफाइल विवरण' : 'Profile Details'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isNe ? 'वेब र एन्ड्रोइडमा साझा गरिएको विवरण' : 'Shared account details across Web & Android'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                      {isNe ? 'मोबाइल नम्बर (वैकल्पिक)' : 'Mobile Number (Optional)'}
                    </label>
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full h-11 rounded-2xl px-3.5 bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-700 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="min-h-[44px] px-5 py-2 rounded-2xl bg-[#0B1F3A] hover:bg-[#132f57] dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-xs active:scale-[0.98] transition-all cursor-pointer"
                    >
                      {t.actions.save}
                    </button>
                  </div>
                </form>
              </div>

              {/* Preferences & App Updates */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80">
                  <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                    {t.account.preferences}
                  </h3>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  <div className="px-5 sm:px-6 py-3.5 min-h-[60px] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Palette className="w-4 h-4" />
                      </span>
                      <div>
                        <span className="font-medium text-[#0B1F3A] dark:text-white block">{t.theme.label}</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isNe ? 'उज्यालो वा गाढा दृश्य' : 'Light, dark, or system appearance'}
                        </span>
                      </div>
                    </div>
                    <ThemeModeSelector />
                  </div>

                  <div className="px-5 sm:px-6 py-3.5 min-h-[60px] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4" />
                      </span>
                      <div>
                        <span className="font-medium text-[#0B1F3A] dark:text-white block">
                          {isNe ? 'प्रदर्शन भाषा' : 'Display Language'}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {currentLang === 'en' ? 'English active' : 'नेपाली सक्रिय'}
                        </span>
                      </div>
                    </div>
                    <Button variant="secondary" size="sm" onClick={onToggleLang}>
                      <span>{currentLang === 'en' ? 'English → नेपाली' : 'नेपाली → English'}</span>
                    </Button>
                  </div>

                  <div className="px-5 sm:px-6 py-3.5 min-h-[60px] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 font-bold text-xs">
                        ०९
                      </span>
                      <div>
                        <span className="font-medium text-[#0B1F3A] dark:text-white block">
                          {t.account.devanagariDigits}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isNe ? 'मिति र अङ्कहरू देवनागरीमा देखाउनुहोस्' : 'Display numerals in Devanagari script'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={devanagariNumerals}
                      onClick={() => {
                        triggerHaptic('light');
                        onToggleDevanagariNumerals();
                      }}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        devanagariNumerals ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                          devanagariNumerals ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="px-5 sm:px-6 py-3.5 min-h-[60px] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4" />
                      </span>
                      <div>
                        <span className="font-medium text-[#0B1F3A] dark:text-white block">
                          {t.account.apkSyncSettings}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {isNe ? 'स्वचालित एप अपडेट जाँच' : 'Automatic background app updates'}
                        </span>
                      </div>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => openAppSyncModal()}>
                      <span>{isNe ? 'अपडेट जाँच गर्नुहोस्' : 'Check for Update'}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Linked Devices + Saved Shortcuts + Data & Support */}
            <div className="lg:col-span-5 space-y-6">
              {/* Linked Devices */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-2.5">
                  <Laptop className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                    {t.account.linkedDevices} ({linkedDevices.length})
                  </h3>
                </div>

                {linkedDevices.length > 0 ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                    {linkedDevices.map((dev) => {
                      const isThisDevice = Boolean(currentDeviceId && dev.id === currentDeviceId);
                      return (
                        <li key={dev.id} className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                              {dev.platform === 'android-apk' ? (
                                <Smartphone className="w-4 h-4" />
                              ) : (
                                <Laptop className="w-4 h-4" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium text-[#0B1F3A] dark:text-white truncate">
                                {dev.deviceLabel} · {dev.platform}
                                {isThisDevice && (
                                  <span className="ml-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                                    · This Device
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                v{dev.appVersion} · {dev.revoked ? 'Revoked' : dev.lastSyncState}
                              </p>
                            </div>
                          </div>
                          {!dev.revoked && !isThisDevice && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => void revokeLinkedDevice(dev.id)}
                            >
                              {t.account.revokeDevice}
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="px-5 sm:px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                    {isCloudSyncVerified
                      ? isNe
                        ? 'सिङ्क पूरा भएपछि सक्रिय डिभाइसहरू यहाँ देखिनेछन्।'
                        : 'Active sessions appear here after verification syncs.'
                      : isNe
                      ? 'वेबसाइट र एन्ड्रोइड एप डिभाइसहरू हेर्न क्लाउड खाता प्रमाणित गर्नुहोस्।'
                      : 'Verify your cloud account to view linked Web and Android devices.'}
                  </p>
                )}
              </div>

              {/* Saved Shortcuts */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Bookmark className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                      {t.account.savedShortcuts}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleResetDashboardLayout()}
                    className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#0B1F3A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isNe ? 'लेआउट रिसेट' : 'Reset Layout'}</span>
                  </button>
                </div>

                {visibleShortcuts.length > 0 ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                    {visibleShortcuts.map((item) => (
                      <li key={item.id} className="px-5 sm:px-6 py-3 min-h-[52px] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigateTab(item.targetId)}
                          className="font-medium text-[#0B1F3A] dark:text-white hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center gap-1.5 cursor-pointer text-left"
                        >
                          <span>{item.title}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleSavedItem(item)}
                          className="text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 text-[11px] font-medium cursor-pointer px-2 py-1"
                        >
                          {isNe ? 'हटाउनुहोस्' : 'Remove'}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-5 sm:px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                    {isNe
                      ? 'गृहपृष्ठबाट कुनै पनि सेवा बुकमार्क गर्नुहोस् र यहाँ छिटो पहुँच पाउनुहोस्।'
                      : 'Bookmark any service card from Home to synchronize your shortcuts across Web and Android.'}
                  </p>
                )}
              </div>

              {/* Data Backup, Privacy & Support ListTile Menu */}
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                    {t.account.dataPortability}
                  </h3>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="w-full px-5 sm:px-6 py-3 min-h-[52px] flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Download className="w-4 h-4" />
                      </span>
                      <span className="font-medium text-[#0B1F3A] dark:text-white">{t.account.exportJson}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>

                  {secondaryRoutes.map((route) => {
                    const Icon = route.icon;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => onNavigateTab(route.id)}
                        className="w-full px-5 sm:px-6 py-3 min-h-[52px] flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${route.tone}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="font-medium text-[#0B1F3A] dark:text-white">{route.label}</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => onNavigateTab('account-deletion')}
                    className="w-full px-5 sm:px-6 py-3 min-h-[52px] flex items-center justify-between gap-3 hover:bg-rose-50/70 dark:hover:bg-rose-950/25 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </span>
                      <span className="font-medium text-rose-600 dark:text-rose-400">
                        {t.footer.accountDeletion}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
