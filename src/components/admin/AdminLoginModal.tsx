import React, { useEffect, useState } from 'react';
import { ShieldCheck, AlertCircle, X, ArrowRight, Chrome, Loader2 } from 'lucide-react';
import { AdminUser } from '../../types/admin';
import {
  authenticateAdminWithFirebaseToken,
  OWNER_ADMIN_EMAIL,
} from '../../utils/superAdminAuth';
import { useSyncAuth } from '../../context/SyncAuthContext';
import { auth, mapFirebaseAuthError } from '../../lib/firebase';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AdminUser) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const { firebaseUser, signInGoogle } = useSyncAuth();
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const finalizeOwnerLogin = async (token: string) => {
    setIsLoading(true);
    setError('');
    try {
      const authResult = await authenticateAdminWithFirebaseToken(token);
      if (authResult.authenticated && authResult.userProfile) {
        const loggedInUser: AdminUser = {
          id: authResult.userProfile.id,
          name: authResult.userProfile.name,
          email: authResult.userProfile.email,
          role: authResult.userProfile.role,
          department: authResult.userProfile.department,
          lastLogin: new Date().toISOString().replace('T', ' ').substring(0, 16),
          status: 'Active',
          permissions: authResult.userProfile.permissions,
        };
        onLoginSuccess(loggedInUser);
        onClose();
      } else {
        setError(authResult.errorMessage || 'Access Denied: Owner Google account verification failed.');
      }
    } catch {
      setError('Unable to verify Google Sign-In session. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !firebaseUser) return;
    if (firebaseUser.email?.toLowerCase() === OWNER_ADMIN_EMAIL && firebaseUser.emailVerified) {
      void firebaseUser.getIdToken().then((token) => {
        if (token) void finalizeOwnerLogin(token);
      });
    }
  }, [isOpen, firebaseUser]);

  if (!isOpen) return null;

  const handleGoogleOwnerSignIn = async () => {
    setError('');
    setIsLoading(true);
    try {
      if (
        firebaseUser &&
        firebaseUser.email?.toLowerCase() === OWNER_ADMIN_EMAIL &&
        firebaseUser.emailVerified
      ) {
        const token = await firebaseUser.getIdToken();
        await finalizeOwnerLogin(token);
        return;
      }

      const result = await signInGoogle();
      if (result && 'launchedExternalBrowser' in result && result.launchedExternalBrowser) {
        setIsLoading(false);
        return;
      }
      if (result && 'redirected' in result && result.redirected) {
        return;
      }

      const activeUser = auth.currentUser;
      if (!activeUser) {
        setIsLoading(false);
        return;
      }

      if (activeUser.email?.toLowerCase() !== OWNER_ADMIN_EMAIL || !activeUser.emailVerified) {
        setError(`Signed in as ${activeUser.email || 'another user'}. Please select the verified platform owner Google account.`);
        setIsLoading(false);
        return;
      }

      const token = await activeUser.getIdToken();
      await finalizeOwnerLogin(token);
    } catch (err: any) {
      setIsLoading(false);
      if (err?.code !== 'auth/popup-closed-by-user') {
        setError(mapFirebaseAuthError(err));
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl text-white">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">Owner Command Gateway</h2>
            <p className="text-xs text-slate-400 font-medium mt-0.5">Passwordless Google Account Verification</p>
          </div>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed">
            No password or PIN required. Continue with your verified Google account to open the SAARTHI Command Center immediately.
          </div>

          <button
            type="button"
            onClick={() => void handleGoogleOwnerSignIn()}
            disabled={isLoading}
            className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-950/40 border border-amber-400/30 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Owner Session...</span>
              </>
            ) : (
              <>
                <Chrome className="w-4 h-4" />
                <span>Continue with Google (Owner Access)</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </>
            )}
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-800 text-center">
          <p className="text-[11px] text-slate-500 font-mono">
            SAARTHI Gateway • Passwordless Cryptographic Verification
          </p>
        </div>
      </div>
    </div>
  );
};
