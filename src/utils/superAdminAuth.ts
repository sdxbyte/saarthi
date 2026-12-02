import { auth } from '../lib/firebase';

export const OWNER_ADMIN_EMAIL = 'sudipadhikari8107@gmail.com';

export interface SuperAdminCreds {
  username: string;
  email: string;
  authMode: string;
  lastUpdated: string;
}

export interface DelegatedAdminAccount {
  id: string;
  usernameOrEmail: string;
  name: string;
  role: 'Admin' | 'Moderator' | 'Support';
  department: string;
  status: 'Active' | 'Revoked';
  dateAdded: string;
}

const DELEGATED_KEY = 'saarthi_delegated_admin_accounts';
const ADMIN_TOKEN_KEY = 'saarthi_admin_session_token';

export function getAdminSessionToken(): string {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminSessionToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // ignore storage restriction
  }
}

export function getAdminAuthHeaders(): Record<string, string> {
  const token = getAdminSessionToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['x-admin-token'] = token;
  }
  return headers;
}

export async function adminFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  let token = getAdminSessionToken();

  if (!token && auth.currentUser && auth.currentUser.email?.toLowerCase() === OWNER_ADMIN_EMAIL && auth.currentUser.emailVerified) {
    try {
      token = await auth.currentUser.getIdToken();
    } catch {
      token = '';
    }
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
    headers.set('x-admin-token', token);
  }

  return fetch(input, {
    ...init,
    credentials: 'include',
    headers,
  });
}

export async function logoutAdminAsync(): Promise<void> {
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Best-effort server session revocation
  } finally {
    setAdminSessionToken(null);
  }
}

export function getSuperAdminCreds(): SuperAdminCreds {
  return {
    username: 'S.adhikari',
    email: OWNER_ADMIN_EMAIL,
    authMode: 'Passwordless Google Sign-In',
    lastUpdated: new Date().toISOString(),
  };
}

export function getDelegatedAdmins(): DelegatedAdminAccount[] {
  const saved = localStorage.getItem(DELEGATED_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse delegated admins:', e);
    }
  }
  return [];
}

export function saveDelegatedAdmins(list: DelegatedAdminAccount[]): void {
  localStorage.setItem(DELEGATED_KEY, JSON.stringify(list));
}

export function addDelegatedAdmin(
  account: Omit<DelegatedAdminAccount, 'id' | 'dateAdded'>
): DelegatedAdminAccount {
  const current = getDelegatedAdmins();
  const newAccount: DelegatedAdminAccount = {
    ...account,
    id: `ADM-DEL-${Date.now().toString().slice(-4)}`,
    dateAdded: new Date().toISOString().substring(0, 10),
  };
  const updated = [newAccount, ...current];
  saveDelegatedAdmins(updated);
  return newAccount;
}

export function revokeDelegatedAdmin(id: string): void {
  const current = getDelegatedAdmins();
  const updated = current.map((item) => (item.id === id ? { ...item, status: 'Revoked' as const } : item));
  saveDelegatedAdmins(updated);
}

export interface AdminAuthResponse {
  authenticated: boolean;
  isSuperAdmin: boolean;
  token?: string;
  userProfile?: {
    id: string;
    name: string;
    email: string;
    role: 'Super Admin' | 'Admin' | 'Moderator' | 'Support';
    department: string;
    permissions: string[];
  };
  errorMessage?: string;
}

export async function authenticateAdminWithFirebaseToken(idToken: string): Promise<AdminAuthResponse> {
  const cleanToken = idToken.trim();
  if (!cleanToken) {
    return {
      authenticated: false,
      isSuperAdmin: false,
      errorMessage: 'Google Sign-In verification is required.',
    };
  }

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify({ idToken: cleanToken }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success && data.userProfile) {
      if (data.token) {
        setAdminSessionToken(data.token);
      }
      return {
        authenticated: true,
        isSuperAdmin: data.userProfile.role === 'Super Admin',
        token: data.token,
        userProfile: data.userProfile,
      };
    }

    return {
      authenticated: false,
      isSuperAdmin: false,
      errorMessage: data.message || data.error || `Access denied (HTTP ${res.status}).`,
    };
  } catch {
    return {
      authenticated: false,
      isSuperAdmin: false,
      errorMessage: 'Unable to reach SAARTHI authentication server.',
    };
  }
}
