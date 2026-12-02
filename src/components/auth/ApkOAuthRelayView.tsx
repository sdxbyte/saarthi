import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, Loader2, XCircle } from 'lucide-react';
import { getRedirectResult, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import {
  auth,
  extractGoogleTokensFromResult,
  googleProvider,
  isFirebaseConfigured,
  mapFirebaseAuthError,
} from '../../lib/firebase';
import { SaarthiLogo } from '../brand/SaarthiLogo';

export const ApkOAuthRelayView: React.FC = () => {
  const [status, setStatus] = useState<'ready' | 'processing' | 'redirecting' | 'error'>('ready');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deepLinkUrl, setDeepLinkUrl] = useState<string | null>(null);

  const forwardTokensToApk = (idToken?: string | null, accessToken?: string | null) => {
    const params = new URLSearchParams();
    if (idToken) params.set('googleIdToken', idToken);
    if (accessToken) params.set('googleAccessToken', accessToken);
    const target = `com.sdxbyte.saarthi://auth?${params.toString()}`;
    setDeepLinkUrl(target);
    setStatus('redirecting');
    window.location.href = target;
  };

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setStatus('error');
      setErrorMsg('Firebase authentication is not configured.');
      return;
    }

    let cancelled = false;
    setStatus('processing');

    void getRedirectResult(auth)
      .then((result) => {
        if (cancelled) return;
        if (result) {
          const { idToken, accessToken } = extractGoogleTokensFromResult(result);
          if (idToken || accessToken) {
            forwardTokensToApk(idToken, accessToken);
            return;
          }
        }
        setStatus('ready');
      })
      .catch((err: any) => {
        if (cancelled) return;
        setStatus('error');
        setErrorMsg(mapFirebaseAuthError(err));
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleStartGoogleAuth = async () => {
    setErrorMsg(null);
    setStatus('processing');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const { idToken, accessToken } = extractGoogleTokensFromResult(result);
      if (idToken || accessToken) {
        forwardTokensToApk(idToken, accessToken);
        return;
      }
      await signInWithRedirect(auth, googleProvider);
    } catch (err: any) {
      const code = err?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      setStatus('error');
      setErrorMsg(mapFirebaseAuthError(err));
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#F6F8FB] dark:bg-[#080D18] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-xl overflow-hidden">
        <div className="bg-gradient-to-br from-[#0B1F3A] via-[#102A4C] to-[#163663] text-white p-6 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/12 border border-white/15 flex items-center justify-center shrink-0">
            <SaarthiLogo variant="compact" theme="dark" size={28} />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight">SAARTHI Android Sign-In</h1>
            <p className="text-xs text-blue-100/85">Sync Website &amp; Android APK in one account</p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {status === 'redirecting' && deepLinkUrl ? (
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[#0B1F3A] dark:text-white">
                  Signed In Successfully
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Returning to the SAARTHI app. If it does not open automatically, tap below.
                </p>
              </div>
              <a
                href={deepLinkUrl}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-[#0B1F3A] dark:bg-blue-600 text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <span>Return to SAARTHI App</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Continue with your Google account to link your SAARTHI Android app and Website Expiry
                Reminders, Shortcuts, and Settings automatically.
              </p>

              <button
                type="button"
                disabled={status === 'processing'}
                onClick={() => void handleStartGoogleAuth()}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-[#0B1F3A] hover:bg-[#132f57] dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                {status === 'processing' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <span>Continue with Google</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
