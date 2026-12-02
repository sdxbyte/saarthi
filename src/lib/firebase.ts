import { getApp, getApps, initializeApp, FirebaseApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { isNativeAndroidShell } from '../utils/apiClient';
import { openExternalUrl } from '../utils/externalLinks';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig?.projectId &&
      firebaseConfig.projectId !== 'remixed-project-id' &&
      firebaseConfig?.apiKey &&
      firebaseConfig?.firestoreDatabaseId &&
      firebaseConfig.firestoreDatabaseId !== 'remixed-firestore-database-id'
  );
}

const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db: Firestore =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);

export const auth: Auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function mapFirebaseAuthError(err: any): string {
  const code = err?.code || '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in window was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return hostname
        ? `Google Sign-In is not yet authorized for "${hostname}" in Firebase Authorized Domains.`
        : 'This domain is not listed in Firebase Authorized Domains.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not currently enabled in Firebase Authentication providers.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google Sign-In popup is restricted in this embedded view. Open SAARTHI directly in a browser tab and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account with this email already exists using a different credential. Please continue with your primary Google account.';
    case 'auth/too-many-requests':
      return 'Too many sign-in attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network unavailable. Check your internet connection and try again.';
    case 'auth/internal-error':
    case 'auth/configuration-not-found':
      return err?.message || 'Google Sign-In configuration could not connect to Firebase Authentication.';
    default:
      return err?.message || 'Unable to complete Google Sign-In right now.';
  }
}

export function extractGoogleTokensFromResult(result: any): {
  idToken: string | null;
  accessToken: string | null;
} {
  if (!result) return { idToken: null, accessToken: null };
  try {
    const cred = GoogleAuthProvider.credentialFromResult(result);
    return {
      idToken: cred?.idToken || null,
      accessToken: cred?.accessToken || null,
    };
  } catch {
    return { idToken: null, accessToken: null };
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testConnection(): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied when unauthenticated still proves Firestore server reachability
    return true;
  }
}

if (typeof window !== 'undefined' && typeof import.meta !== 'undefined' && !(import.meta as any).vitest) {
  if (!connectionTested) {
    connectionTested = true;
    void testConnection();
  }
}

export async function checkRedirectAuthResult() {
  if (!isFirebaseConfigured()) return null;
  try {
    return await getRedirectResult(auth);
  } catch {
    return null;
  }
}

export async function signInWithGoogleCredentialToken(
  idToken?: string | null,
  accessToken?: string | null
) {
  const cleanedId = typeof idToken === 'string' ? idToken.trim() : '';
  const cleanedAccess = typeof accessToken === 'string' ? accessToken.trim() : '';
  if (!cleanedId && !cleanedAccess) {
    throw new Error('Missing Google sign-in token.');
  }
  const credential = GoogleAuthProvider.credential(
    cleanedId || null,
    cleanedAccess || null
  );
  return signInWithCredential(auth, credential);
}

let gisScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityServicesScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Browser environment required for Google Sign-In.'));
  }
  if ((window as any).google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) return gisScriptPromise;

  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In SDK.')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(new Error('Failed to load Google Sign-In SDK.'));
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

export async function signInViaGoogleIdentityServices(): Promise<any> {
  const clientId = (firebaseConfig as any)?.oAuthClientId;
  if (!clientId) {
    throw new Error('Google OAuth client ID is not configured.');
  }
  await loadGoogleIdentityServicesScript();
  const oauth2 = (window as any).google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new Error('Google Identity Services unavailable.');
  }

  const tokenResponse = await new Promise<{ access_token?: string; error?: string }>((resolve, reject) => {
    try {
      const client = oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        prompt: 'select_account',
        callback: (resp: any) => {
          if (resp?.error) {
            reject(new Error(resp.error_description || resp.error));
          } else {
            resolve(resp);
          }
        },
        error_callback: (err: any) => {
          reject(new Error(err?.message || err?.type || 'Google Sign-In popup was cancelled.'));
        },
      });
      client.requestAccessToken();
    } catch (err) {
      reject(err);
    }
  });

  if (!tokenResponse?.access_token) {
    throw new Error('Google did not issue an access token.');
  }

  return signInWithGoogleCredentialToken(null, tokenResponse.access_token);
}

function isInsideCrossOriginIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGoogleAccount(): Promise<
  { launchedExternalBrowser?: boolean; redirected?: boolean } | any
> {
  if (isNativeAndroidShell()) {
    await openExternalUrl('https://saarthi.dpdns.org/auth-apk?source=apk');
    return { launchedExternalBrowser: true };
  }

  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err: any) {
    const code = err?.code || '';

    if (
      (code === 'auth/unauthorized-domain' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/internal-error') &&
      (firebaseConfig as any)?.oAuthClientId
    ) {
      try {
        return await signInViaGoogleIdentityServices();
      } catch {
        // Surface the clear Firebase error below if GIS origin check also rejects
      }
    }

    if (
      (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') &&
      !isInsideCrossOriginIframe()
    ) {
      await signInWithRedirect(auth, googleProvider);
      return { redirected: true };
    }

    throw err;
  }
}

export async function reloadCurrentFirebaseUser() {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  return auth.currentUser;
}

export async function signOutFirebaseAccount() {
  return firebaseSignOut(auth);
}

export { firebaseConfig, app };
