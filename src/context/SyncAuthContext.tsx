import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc as fsDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  checkRedirectAuthResult,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  signInWithGoogleAccount,
  signInWithGoogleCredentialToken,
  signOutFirebaseAccount,
} from '../lib/firebase';
import { getDateInTimeZone } from '../services/nepaliCalendarFullData';
import {
  offlineDb,
  SixStateSyncStatus,
  SyncConflictRecord,
} from '../services/offlineDb';
import {
  createPreMigrationBackupJson,
  detectLegacyLocalData,
  ensureUserRootDocument,
  getOrCreateDeviceId,
  listUserDevicesFromCloud,
  migrateLegacyLocalDataToCloud,
  registerCurrentDeviceSession,
  subscribeToCurrentDeviceRevocation,
  subscribeToUserDevices,
  subscribeToUserProfile,
  syncEngine,
} from '../services/syncEngine';
import { UserProfile } from '../types';
import { KeeperItem } from '../types/sajiloTypes';
import {
  logoutCitizen,
  setActiveCitizenSession,
} from '../utils/citizenAuthStore';
import { convertAdToBs } from '../utils/bsAdConverter';

export interface SavedItem {
  id: string;
  kind: 'shortcut' | 'saved_service' | 'watchlist' | 'note';
  targetId: string;
  title: string;
  subtitle?: string;
  tags?: string[];
  pinned: boolean;
}

export interface LinkedDeviceInfo {
  id: string;
  platform: 'web' | 'pwa' | 'android-apk';
  deviceLabel: string;
  appVersion: string;
  revoked: boolean;
  lastSyncState: SixStateSyncStatus;
}

interface SyncAuthContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  isOnline: boolean;
  isCloudSyncVerified: boolean;
  userProfile: UserProfile;
  setLocalUserProfile: (profile: UserProfile) => void;
  signInGoogle: () => Promise<{ launchedExternalBrowser?: boolean; redirected?: boolean } | void>;
  signInWithGoogleToken: (idToken?: string | null, accessToken?: string | null) => Promise<void>;
  signOutAll: () => Promise<void>;
  syncStatus: SixStateSyncStatus;
  pendingCount: number;
  conflicts: SyncConflictRecord[];
  lastSyncedAtIso: string | null;
  syncError: string | null;
  keeperItems: KeeperItem[];
  savedItems: SavedItem[];
  linkedDevices: LinkedDeviceInfo[];
  hasPendingLegacyMigration: boolean;
  upsertKeeperItem: (item: KeeperItem) => Promise<void>;
  deleteKeeperItem: (id: string) => Promise<void>;
  toggleSavedItem: (item: SavedItem) => Promise<void>;
  upsertSavedItemRecord: (item: SavedItem) => Promise<void>;
  resolveSyncConflict: (
    conflictId: string,
    strategy: 'keep_local' | 'keep_remote' | 'merge_both'
  ) => Promise<void>;
  triggerManualSync: () => Promise<void>;
  runLegacyMigration: () => Promise<{ keeperMigrated: number }>;
  downloadPreMigrationBackup: () => void;
  exportAllUserDataJson: () => string;
  revokeLinkedDevice: (deviceId: string) => Promise<void>;
}

const SyncAuthContext = createContext<SyncAuthContextValue | undefined>(undefined);

declare const __SAARTHI_APP_VERSION__: string | undefined;

export const SyncAuthProvider: React.FC<{
  children: React.ReactNode;
  preferredTheme?: 'light' | 'dark' | 'system';
  preferredLang?: 'en' | 'ne';
  devanagariNumerals?: boolean;
}> = ({
  children,
  preferredTheme = 'dark',
  preferredLang = 'en',
  devanagariNumerals = false,
}) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: '',
    email: '',
    isLoggedIn: false,
  });

  const [syncStatus, setSyncStatus] = useState<SixStateSyncStatus>(
    isOnline ? 'synced' : 'offline'
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [conflicts, setConflicts] = useState<SyncConflictRecord[]>([]);
  const [lastSyncedAtIso, setLastSyncedAtIso] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [keeperItems, setKeeperItems] = useState<KeeperItem[]>([]);
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [linkedDevices, setLinkedDevices] = useState<LinkedDeviceInfo[]>([]);
  const [hasPendingLegacyMigration, setHasPendingLegacyMigration] = useState<boolean>(() => {
    return detectLegacyLocalData().hasData;
  });

  const refreshFromOfflineDb = useCallback(async () => {
    try {
      const [k, s, c, statusSnap] = await Promise.all([
        offlineDb.listEntities<KeeperItem>('keeperItems'),
        offlineDb.listEntities<SavedItem>('savedItems'),
        offlineDb.listConflicts(),
        syncEngine.getStatusSnapshot(isOnline),
      ]);
      setKeeperItems(k.map((r) => r.data));
      setSavedItems(s.map((r) => r.data));
      setConflicts(c);
      setSyncStatus(statusSnap.status);
      setPendingCount(statusSnap.pendingCount);
      setLastSyncedAtIso(statusSnap.lastSyncedAtIso);
      setSyncError(statusSnap.lastError);
      setHasPendingLegacyMigration(detectLegacyLocalData().hasData);
    } catch (err: any) {
      setSyncError(err?.message || 'Local offline store warning');
    }
  }, [isOnline]);

  useEffect(() => {
    void refreshFromOfflineDb();
    const unsub = syncEngine.subscribe(() => {
      void refreshFromOfflineDb();
    });
    return unsub;
  }, [refreshFromOfflineDb]);

  // Network online / offline detection + automatic outbox flush on reconnect
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        void syncEngine.flushOutbox(firebaseUser.uid).then(() => refreshFromOfflineDb());
      } else {
        void refreshFromOfflineDb();
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [firebaseUser?.emailVerified, firebaseUser?.uid, refreshFromOfflineDb]);

  const handleDeviceRevoked = useCallback(async () => {
    const notice = 'This device session was revoked from another device. Please sign in again to re-authorize.';
    await offlineDb.setMeta('lastSyncError', notice);
    setSyncError(notice);
    try {
      if (isFirebaseConfigured() && auth.currentUser) {
        await signOutFirebaseAccount();
      }
    } finally {
      logoutCitizen();
      const empty: UserProfile = { isLoggedIn: false, name: '', email: '' };
      setUserProfile(empty);
      setActiveCitizenSession(null);
      setLinkedDevices([]);
      try {
        window.localStorage.setItem('saarthi_user_profile', JSON.stringify(empty));
      } catch {
        // ignore
      }
    }
  }, []);

  // Firebase Authentication & Cloud Listener Lifecycle
  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setAuthReady(true);
      return;
    }

    void checkRedirectAuthResult();

    let detachListeners: (() => void) | null = null;
    let detachDeviceListener: (() => void) | null = null;
    let detachProfileListener: (() => void) | null = null;
    let detachDevicesListListener: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);

      if (detachListeners) {
        detachListeners();
        detachListeners = null;
      }
      if (detachDeviceListener) {
        detachDeviceListener();
        detachDeviceListener = null;
      }
      if (detachProfileListener) {
        detachProfileListener();
        detachProfileListener = null;
      }
      if (detachDevicesListListener) {
        detachDevicesListListener();
        detachDevicesListListener = null;
      }

      if (fbUser) {
        const nextProfile: UserProfile = {
          isLoggedIn: true,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'SAARTHI Citizen',
          email: fbUser.email || '',
          avatarUrl: fbUser.photoURL || undefined,
          memberSince: fbUser.metadata.creationTime || undefined,
        };
        setUserProfile((prev) => ({
          ...prev,
          ...nextProfile,
          phone: prev.phone,
        }));
        setActiveCitizenSession(nextProfile);

        // Firestore rules enforce request.auth.token.email_verified == true.
        // Keep edits queued locally in IndexedDB until the account email is verified.
        if (!fbUser.emailVerified) {
          setSyncError('Email verification required before cloud sync activates. Local data remains safe.');
          await refreshFromOfflineDb();
          return;
        }

        try {
          setSyncError(null);
          const appVer =
            typeof __SAARTHI_APP_VERSION__ !== 'undefined' ? __SAARTHI_APP_VERSION__ : '1.0.0';

          // Ensure /users/{uid} root profile exists FIRST before registering subcollections
          // (firestore.rules requires userProfileExists(userId) for /devices/{deviceId} creation)
          const hydrated = await ensureUserRootDocument(fbUser.uid, {
            email: nextProfile.email,
            displayName: nextProfile.name,
            photoUrl: nextProfile.avatarUrl,
            preferredTheme,
            preferredLang,
            devanagariNumerals,
          });
          if (hydrated) {
            const mergedProfile: UserProfile = {
              ...nextProfile,
              name: hydrated.displayName || nextProfile.name,
              phone: hydrated.phone,
              avatarUrl: hydrated.photoUrl || nextProfile.avatarUrl,
            };
            setUserProfile((prev) => ({ ...prev, ...mergedProfile }));
            setActiveCitizenSession(mergedProfile);
          }

          const sessionInfo = await registerCurrentDeviceSession(
            fbUser.uid,
            appVer,
            isOnline ? 'synced' : 'offline'
          );
          if (sessionInfo.revoked) {
            await handleDeviceRevoked();
            return;
          }

          const devices = await listUserDevicesFromCloud(fbUser.uid);
          setLinkedDevices(devices as LinkedDeviceInfo[]);

          detachDeviceListener = subscribeToCurrentDeviceRevocation(
            fbUser.uid,
            sessionInfo.deviceId,
            () => {
              void handleDeviceRevoked();
            }
          );

          detachProfileListener = subscribeToUserProfile(fbUser.uid, (remoteProf) => {
            setUserProfile((prev) => {
              const updated: UserProfile = {
                ...prev,
                isLoggedIn: true,
                name: remoteProf.displayName || prev.name,
                phone: remoteProf.phone ?? prev.phone,
                avatarUrl: remoteProf.photoUrl || prev.avatarUrl,
              };
              setActiveCitizenSession(updated);
              return updated;
            });
          });

          detachDevicesListListener = subscribeToUserDevices(fbUser.uid, (liveDevices) => {
            setLinkedDevices(liveDevices as LinkedDeviceInfo[]);
          });

          detachListeners = syncEngine.attachCloudListeners(fbUser.uid, () => {
            void refreshFromOfflineDb();
          });

          if (isOnline) {
            await syncEngine.flushOutbox(fbUser.uid);
          }
          await refreshFromOfflineDb();
        } catch (err: any) {
          setSyncError(err?.message || 'Cloud sync initialization warning');
        }
      }
    });

    return () => {
      unsubAuth();
      if (detachListeners) detachListeners();
      if (detachDeviceListener) detachDeviceListener();
      if (detachProfileListener) detachProfileListener();
      if (detachDevicesListListener) detachDevicesListListener();
    };
  }, [devanagariNumerals, handleDeviceRevoked, isOnline, preferredLang, preferredTheme, refreshFromOfflineDb]);

  const activeCloudUid = firebaseUser?.emailVerified ? firebaseUser.uid : null;

  const setLocalUserProfile = useCallback((profile: UserProfile) => {
    setUserProfile(profile);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('saarthi_user_profile', JSON.stringify(profile));
      }
      setActiveCitizenSession(profile.isLoggedIn ? profile : null);
    } catch {
      // ignore
    }
    if (activeCloudUid && profile.isLoggedIn) {
      void ensureUserRootDocument(
        activeCloudUid,
        {
          email: profile.email,
          displayName: profile.name,
          phone: profile.phone,
          photoUrl: profile.avatarUrl,
          preferredTheme,
          preferredLang,
          devanagariNumerals,
        },
        true
      );
    }
  }, [activeCloudUid, devanagariNumerals, preferredLang, preferredTheme]);

  const signInGoogle = useCallback(async () => {
    const res = await signInWithGoogleAccount();
    if (res?.launchedExternalBrowser) {
      return { launchedExternalBrowser: true };
    }
    if (res?.redirected) {
      return { redirected: true };
    }
  }, []);

  const signInWithGoogleToken = useCallback(
    async (idToken?: string | null, accessToken?: string | null) => {
      await signInWithGoogleCredentialToken(idToken, accessToken);
    },
    []
  );

  const signOutAll = useCallback(async () => {
    try {
      if (isFirebaseConfigured() && auth.currentUser) {
        await signOutFirebaseAccount();
      }
    } finally {
      logoutCitizen();
      const empty: UserProfile = { isLoggedIn: false, name: '', email: '' };
      setUserProfile(empty);
      setActiveCitizenSession(null);
      setLinkedDevices([]);
      try {
        window.localStorage.setItem('saarthi_user_profile', JSON.stringify(empty));
      } catch {
        // ignore
      }
    }
  }, []);

  const upsertKeeperItem = useCallback(
    async (item: KeeperItem) => {
      await syncEngine.queueUpsert('keeperItems', item.id, item, activeCloudUid);
      await refreshFromOfflineDb();
    },
    [activeCloudUid, refreshFromOfflineDb]
  );

  const deleteKeeperItem = useCallback(
    async (id: string) => {
      await syncEngine.queueDelete('keeperItems', id, activeCloudUid);
      await refreshFromOfflineDb();
    },
    [activeCloudUid, refreshFromOfflineDb]
  );

  const toggleSavedItem = useCallback(
    async (item: SavedItem) => {
      const existing = savedItems.find((s) => s.id === item.id);
      if (existing) {
        await syncEngine.queueDelete('savedItems', item.id, activeCloudUid);
      } else {
        await syncEngine.queueUpsert('savedItems', item.id, item, activeCloudUid);
      }
      await refreshFromOfflineDb();
    },
    [activeCloudUid, refreshFromOfflineDb, savedItems]
  );

  const upsertSavedItemRecord = useCallback(
    async (item: SavedItem) => {
      await syncEngine.queueUpsert('savedItems', item.id, item, activeCloudUid);
      await refreshFromOfflineDb();
    },
    [activeCloudUid, refreshFromOfflineDb]
  );

  const resolveSyncConflict = useCallback(
    async (conflictId: string, strategy: 'keep_local' | 'keep_remote' | 'merge_both') => {
      await syncEngine.resolveConflict(conflictId, strategy, activeCloudUid);
      await refreshFromOfflineDb();
    },
    [activeCloudUid, refreshFromOfflineDb]
  );

  const triggerManualSync = useCallback(async () => {
    if (!isOnline) {
      setSyncStatus('offline');
      return;
    }
    if (!activeCloudUid) {
      await refreshFromOfflineDb();
      return;
    }
    setSyncStatus('syncing');
    const devices = await listUserDevicesFromCloud(activeCloudUid);
    const currentId = await getOrCreateDeviceId();
    const currentDevice = devices.find((d) => d.id === currentId);
    if (currentDevice?.revoked === true) {
      await handleDeviceRevoked();
      return;
    }
    setLinkedDevices(devices as LinkedDeviceInfo[]);
    await syncEngine.flushOutbox(activeCloudUid);
    await refreshFromOfflineDb();
  }, [activeCloudUid, handleDeviceRevoked, isOnline, refreshFromOfflineDb]);

  const runLegacyMigration = useCallback(async () => {
    const res = await migrateLegacyLocalDataToCloud(syncEngine, activeCloudUid);
    await refreshFromOfflineDb();
    return res;
  }, [activeCloudUid, refreshFromOfflineDb]);

  const downloadPreMigrationBackup = useCallback(() => {
    const snap = detectLegacyLocalData();
    const json = createPreMigrationBackupJson(snap);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saarthi-local-backup-${getDateInTimeZone(new Date(), 'Asia/Kathmandu').adDateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const exportAllUserDataJson = useCallback(() => {
    const adDate = getDateInTimeZone(new Date(), 'Asia/Kathmandu').adDateStr;
    return JSON.stringify(
      {
        platform: 'SAARTHI',
        exportedAtIso: new Date().toISOString(),
        adDate,
        bsDate: convertAdToBs(adDate),
        account: {
          uid: firebaseUser?.uid || null,
          name: userProfile.name,
          email: userProfile.email,
        },
        keeperItems,
        savedItems,
        linkedDevices,
        conflicts,
      },
      null,
      2
    );
  }, [conflicts, firebaseUser?.uid, keeperItems, linkedDevices, savedItems, userProfile.email, userProfile.name]);

  const revokeLinkedDevice = useCallback(
    async (deviceId: string) => {
      if (!firebaseUser?.uid) return;
      const path = `users/${firebaseUser.uid}/devices/${deviceId}`;
      try {
        await setDoc(
          fsDoc(db, 'users', firebaseUser.uid, 'devices', deviceId),
          {
            revoked: true,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        const devices = await listUserDevicesFromCloud(firebaseUser.uid);
        setLinkedDevices(devices as LinkedDeviceInfo[]);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [firebaseUser?.uid]
  );

  const value = useMemo<SyncAuthContextValue>(
    () => ({
      firebaseUser,
      authReady,
      isOnline,
      isCloudSyncVerified: Boolean(firebaseUser?.emailVerified),
      userProfile,
      setLocalUserProfile,
      signInGoogle,
      signInWithGoogleToken,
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
      upsertKeeperItem,
      deleteKeeperItem,
      toggleSavedItem,
      upsertSavedItemRecord,
      resolveSyncConflict,
      triggerManualSync,
      runLegacyMigration,
      downloadPreMigrationBackup,
      exportAllUserDataJson,
      revokeLinkedDevice,
    }),
    [
      authReady,
      conflicts,
      deleteKeeperItem,
      downloadPreMigrationBackup,
      exportAllUserDataJson,
      firebaseUser,
      hasPendingLegacyMigration,
      isOnline,
      keeperItems,
      lastSyncedAtIso,
      linkedDevices,
      pendingCount,
      revokeLinkedDevice,
      resolveSyncConflict,
      runLegacyMigration,
      savedItems,
      setLocalUserProfile,
      signInGoogle,
      signInWithGoogleToken,
      signOutAll,
      syncError,
      syncStatus,
      toggleSavedItem,
      triggerManualSync,
      upsertKeeperItem,
      upsertSavedItemRecord,
      userProfile,
    ]
  );

  return <SyncAuthContext.Provider value={value}>{children}</SyncAuthContext.Provider>;
};

export function useSyncAuth(): SyncAuthContextValue {
  const ctx = useContext(SyncAuthContext);
  if (!ctx) {
    throw new Error('useSyncAuth must be used within a SyncAuthProvider');
  }
  return ctx;
}
