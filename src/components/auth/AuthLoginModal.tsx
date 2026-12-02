import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  Laptop,
  LogOut,
  RefreshCw,
  ShieldCheck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { logoutCitizen } from '../../utils/citizenAuthStore';
import { SaarthiLogo } from '../brand/SaarthiLogo';
import { useSyncAuth } from '../../context/SyncAuthContext';
import { SyncStatusBadge } from '../common/SyncStatusBadge';
import { isFirebaseConfigured, mapFirebaseAuthError } from '../../lib/firebase';
import { triggerHaptic } from '../../utils/appFeedback';

interface AuthLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onLogin: (profile: UserProfile) => void;
  onLogout: () => void;
  onUpdateProfile?: (profile: UserProfile) => void;
  onOpenAccountDeletion?: () => void;
  currentLang: 'en' | 'ne';
  theme: 'dark' | 'light';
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

export const AuthLoginModal: React.FC<AuthLoginModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onLogout,
  onUpdateProfile,
  onOpenAccountDeletion,
  currentLang,
  theme,
}) => {
  const {
    firebaseUser,
    signInGoogle,
    signOutAll,
    syncStatus,
    pendingCount,
    conflicts,
    keeperItems,
    linkedDevices,
    hasPendingLegacyMigration,
    triggerManualSync,
    runLegacyMigration,
    downloadPreMigrationBackup,
    exportAllUserDataJson,
    revokeLinkedDevice,
  } = useSyncAuth();

  const [authError, setAuthError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editPhone, setEditPhone] = useState(userProfile.phone || '');
  const [editSuccess, setEditSuccess] = useState(false);

  useEffect(() => {
    setEditPhone(userProfile.phone || '');
  }, [userProfile.phone]);

  useEffect(() => {
    if (isOpen && firebaseUser && authError === null && successMsg?.includes('browser window')) {
      setSuccessMsg('Signed in with Google. Website and Android data now sync together.');
      const t = setTimeout(() => onClose(), 700);
      return () => clearTimeout(t);
    }
  }, [authError, firebaseUser, isOpen, onClose, successMsg]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';
  const isNe = currentLang === 'ne';

  const handleGoogleSignIn = async () => {
    triggerHaptic('light');
    setAuthError(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      const result = await signInGoogle();
      if (result && typeof result === 'object' && 'launchedExternalBrowser' in result && result.launchedExternalBrowser) {
        setSuccessMsg('Finish Google Sign-In in the browser window that opened — SAARTHI will resume automatically.');
        return;
      }
      if (result && typeof result === 'object' && 'redirected' in result && result.redirected) {
        setSuccessMsg('Redirecting to Google Sign-In...');
        return;
      }
      triggerHaptic('success');
      setSuccessMsg('Signed in with Google. Website and Android data now sync together.');
      setTimeout(() => onClose(), 700);
    } catch (err: any) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic('light');
    const updated: UserProfile = {
      ...userProfile,
      phone: editPhone.trim() || undefined,
    };
    if (onUpdateProfile) onUpdateProfile(updated);
    setEditSuccess(true);
    setTimeout(() => setEditSuccess(false), 2500);
  };

  const handleLogoutAll = async () => {
    triggerHaptic('medium');
    logoutCitizen();
    await signOutAll();
    onLogout();
    onClose();
  };

  const handleExportAllJson = () => {
    const json = exportAllUserDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saarthi-account-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleMigrateLegacy = async () => {
    const res = await runLegacyMigration();
    setSuccessMsg(`Imported ${res.keeperMigrated} expiry reminder(s) safely.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-sm">
      <div
        className={`relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] border shadow-2xl app-screen-transition ${
          isDark
            ? 'bg-[#0F172A] border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="saarthi-account-modal-title"
      >
        {/* Material 3 Expressive Tonal Hero Header */}
        <div className="sticky top-0 z-10 px-6 pt-3 pb-5 bg-gradient-to-br from-[#0B1F3A] via-[#102A4C] to-[#163663] text-white rounded-b-[24px] shadow-md">
          <div className="w-10 h-1 rounded-full bg-white/30 mx-auto mb-3 sm:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-white/12 border border-white/15 flex items-center justify-center shrink-0">
                <SaarthiLogo variant="compact" theme="dark" size={30} />
              </div>
              <div className="min-w-0">
                <h2 id="saarthi-account-modal-title" className="font-semibold text-base tracking-tight truncate">
                  {userProfile.isLoggedIn
                    ? isNe
                      ? 'सारथी खाता र सिङ्क'
                      : 'SAARTHI Account'
                    : isNe
                      ? 'सारथीमा स्वागत छ'
                      : 'Welcome to SAARTHI'}
                </h2>
                <p className="text-xs text-blue-100/85 truncate mt-0.5">
                  {isNe
                    ? 'Google खाता · वेबसाइट र एन्ड्रोइड एउटै सिङ्क'
                    : 'Google Account · Synced across Website & Android'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-2xl text-blue-100 hover:text-white hover:bg-white/12 active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0"
              aria-label="Close account modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {authError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {userProfile.isLoggedIn ? (
            <div className="space-y-4">
              {/* Flutter Identity Surface */}
              <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {userProfile.avatarUrl ? (
                      <img
                        src={userProfile.avatarUrl}
                        alt={userProfile.name || 'SAARTHI User'}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-[#0B1F3A] dark:bg-blue-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
                        {userProfile.name ? userProfile.name.charAt(0).toUpperCase() : 'S'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#0B1F3A] dark:text-white truncate">
                        {userProfile.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {userProfile.email}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Google Verified · Web &amp; Android
                      </p>
                    </div>
                  </div>
                  <SyncStatusBadge
                    status={syncStatus}
                    pendingCount={pendingCount}
                    conflictCount={conflicts.length}
                    onClick={() => void triggerManualSync()}
                  />
                </div>

                {/* Clean 2-column Tonal Metrics Strip */}
                <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/70 dark:border-slate-800 py-2.5 text-center">
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Expiry Reminders</span>
                    <span className="text-sm font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                      {keeperItems.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Linked Devices</span>
                    <span className="text-sm font-bold font-mono tabular-nums text-[#0B1F3A] dark:text-white">
                      {linkedDevices.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Legacy Local Migration Banner */}
              {hasPendingLegacyMigration && (
                <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 space-y-2.5 text-xs">
                  <p className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <CloudUpload className="w-4 h-4" />
                    Local Records Ready to Import
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={downloadPreMigrationBackup}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium cursor-pointer"
                    >
                      Backup JSON First
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleMigrateLegacy()}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0B1F3A] dark:bg-blue-600 text-white font-semibold cursor-pointer"
                    >
                      Import &amp; Sync
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Profile Details */}
              <form
                onSubmit={handleSaveProfile}
                className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-800 space-y-3 text-xs"
              >
                <h3 className="font-semibold text-sm text-[#0B1F3A] dark:text-white flex items-center gap-2">
                  <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Profile Details
                </h3>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Mobile Number (Optional)</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full h-11 rounded-2xl px-3.5 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 font-mono text-xs focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className={editSuccess ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-500 dark:text-slate-400'}>
                    {editSuccess ? 'Saved & synced' : 'Synced across Web & Android'}
                  </span>
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 rounded-2xl bg-[#0B1F3A] dark:bg-blue-600 text-white font-semibold active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    Save Profile
                  </button>
                </div>
              </form>

              {/* Linked Devices */}
              {linkedDevices.length > 0 && (
                <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-800 space-y-2.5 text-xs">
                  <h3 className="font-semibold text-sm text-[#0B1F3A] dark:text-white flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Linked Devices ({linkedDevices.length})
                  </h3>
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                    {linkedDevices.map((dev) => (
                      <li key={dev.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium truncate text-[#0B1F3A] dark:text-white">
                            {dev.deviceLabel} · {dev.platform}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            v{dev.appVersion} · {dev.revoked ? 'Revoked' : dev.lastSyncState}
                          </p>
                        </div>
                        {!dev.revoked && (
                          <button
                            type="button"
                            onClick={() => void revokeLinkedDevice(dev.id)}
                            className="min-h-[36px] px-3 py-1 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-[11px] font-medium cursor-pointer shrink-0"
                          >
                            Revoke
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Actions Bar */}
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => void triggerManualSync()}
                  className="min-h-[44px] py-2.5 px-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportAllJson}
                  className="min-h-[44px] py-2.5 px-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogoutAll()}
                  className="min-h-[44px] py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {onOpenAccountDeletion && (
                <button
                  type="button"
                  onClick={onOpenAccountDeletion}
                  className="w-full min-h-[40px] py-2 rounded-2xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium cursor-pointer"
                >
                  Request Account &amp; Data Deletion
                </button>
              )}
            </div>
          ) : (
            /* SIGNED OUT VIEW: Google-Only Sign-In */
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200/80 dark:border-slate-800 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#0B1F3A] dark:text-white mb-0.5">
                    {isNe ? 'Google बाट मात्र सुरक्षित साइन इन' : 'Sign in with your Google Account'}
                  </p>
                  <p>
                    {isNe
                      ? 'तपाईँका म्याद रिमाइन्डर, सर्टकट र सेटिङहरू वेबसाइट र एन्ड्रोइड एपमा स्वतः सिङ्क हुन्छन् (कुनै कागजात भण्डारण गरिँदैन)।'
                      : 'Your expiry reminders, shortcuts, and preferences automatically stay synced across Website and Android (no documents stored).'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSubmitting || !isFirebaseConfigured()}
                onClick={() => void handleGoogleSignIn()}
                className="w-full h-12 px-4 rounded-2xl bg-[#0B1F3A] hover:bg-[#132f57] dark:bg-white dark:hover:bg-slate-100 text-white dark:text-[#0B1F3A] font-semibold text-sm flex items-center justify-center gap-2.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
              >
                <GoogleMark />
                <span>
                  {isSubmitting
                    ? isNe
                      ? 'जोडिँदैछ...'
                      : 'Connecting to Google...'
                    : isNe
                      ? 'Google सँग निरन्तरता दिनुहोस्'
                      : 'Continue with Google'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
