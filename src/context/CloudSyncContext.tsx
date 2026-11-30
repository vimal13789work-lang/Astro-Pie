import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  BackupSummaryCounts,
  SuryaBackupPayload,
  VAULT_SCHEMA_VERSION,
  applyBackupPayloadToLocal,
  buildBackupPayloadFromLocal,
  getBackupSummaryCounts,
} from '../lib/backupAndSync';

export interface CloudVaultMeta {
  deviceLabel: string;
  updatedAtIso: string | null;
  counts: BackupSummaryCounts;
}

interface CloudSyncContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  cloudMeta: CloudVaultMeta | null;
  syncNoticeHi: string | null;
  syncErrorHi: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  pushToCloud: () => Promise<boolean>;
  pullFromCloud: () => Promise<boolean>;
  clearSyncMessages: () => void;
}

const CloudSyncContext = createContext<CloudSyncContextValue | null>(null);

function extractTimestampIso(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate?: unknown }).toDate === 'function'
  ) {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return null;
    }
  }
  return null;
}

function docDataToBackupPayload(
  data: Record<string, unknown>
): SuryaBackupPayload {
  return {
    vaultVersion: VAULT_SCHEMA_VERSION,
    exportedAt: extractTimestampIso(data.updatedAt) ?? new Date().toISOString(),
    deviceLabel:
      typeof data.deviceLabel === 'string' ? data.deviceLabel : 'Cloud Device',
    activeProfileId:
      typeof data.activeProfileId === 'string' ? data.activeProfileId : '',
    preferences:
      data.preferences && typeof data.preferences === 'object'
        ? (data.preferences as Record<string, unknown>)
        : {},
    profiles: Array.isArray(data.profiles)
      ? (data.profiles as Record<string, unknown>[])
      : [],
    partnerProfiles: Array.isArray(data.partnerProfiles)
      ? (data.partnerProfiles as Record<string, unknown>[])
      : [],
    sadhanaData:
      data.sadhanaData && typeof data.sadhanaData === 'object'
        ? (data.sadhanaData as Record<string, unknown>)
        : {},
    journalEntries: Array.isArray(data.journalEntries)
      ? (data.journalEntries as Record<string, unknown>[])
      : [],
    dashaReflections: Array.isArray(data.dashaReflections)
      ? (data.dashaReflections as Record<string, unknown>[])
      : [],
    customVrats: Array.isArray(data.customVrats)
      ? (data.customVrats as Record<string, unknown>[])
      : [],
    babyNameShortlist: Array.isArray(data.babyNameShortlist)
      ? (data.babyNameShortlist as string[])
      : [],
  };
}

export const CloudSyncProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cloudMeta, setCloudMeta] = useState<CloudVaultMeta | null>(null);
  const [syncNoticeHi, setSyncNoticeHi] = useState<string | null>(null);
  const [syncErrorHi, setSyncErrorHi] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudMeta(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Ensure /users/{uid} account anchor exists before vault reads/writes
  const ensureUserAccountDoc = useCallback(async (activeUser: User) => {
    const accountPath = `users/${activeUser.uid}`;
    const accountRef = doc(db, 'users', activeUser.uid);
    const localLang = (() => {
      try {
        const l = localStorage.getItem('surya_panchang_language_v1');
        return l === 'en' || l === 'hinglish' ? l : 'hi';
      } catch {
        return 'hi';
      }
    })();
    const localTheme = (() => {
      try {
        return localStorage.getItem('surya_panchang_theme_v1') === 'dark'
          ? 'dark'
          : 'light';
      } catch {
        return 'light';
      }
    })();
    const safeDisplayName = (activeUser.displayName ?? 'Surya User').slice(0, 80);

    let snap;
    try {
      snap = await getDoc(accountRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, accountPath);
    }

    if (!snap.exists()) {
      try {
        await setDoc(accountRef, {
          ownerId: activeUser.uid,
          displayName: safeDisplayName,
          languageMode: localLang,
          themeMode: localTheme,
          schemaVersion: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, accountPath);
      }
    } else {
      try {
        await updateDoc(accountRef, {
          displayName: safeDisplayName,
          languageMode: localLang,
          themeMode: localTheme,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, accountPath);
      }
    }
  }, []);

  // Attach real-time vault listener ONLY when auth is ready and user is signed in
  useEffect(() => {
    if (!authReady || !user) return;
    let unsub: (() => void) | null = null;
    let cancelled = false;

    const initListener = async () => {
      try {
        await ensureUserAccountDoc(user);
      } catch (err) {
        if (!cancelled) {
          setSyncErrorHi(
            err instanceof Error
              ? err.message.includes('Quota exceeded')
                ? 'क्लाउड कोटा सीमा पूर्ण हो गई है। कृपया कल पुनः प्रयास करें।'
                : 'क्लाउड खाता प्रारंभ करने में त्रुटि आई।'
              : 'क्लाउड खाता प्रारंभ करने में त्रुटि आई।'
          );
        }
        return;
      }

      if (cancelled) return;
      const vaultPath = `users/${user.uid}/vaults/main`;
      const vaultRef = doc(db, 'users', user.uid, 'vaults', 'main');

      unsub = onSnapshot(
        vaultRef,
        (snapshot) => {
          if (!snapshot.exists()) {
            setCloudMeta(null);
            return;
          }
          const raw = snapshot.data() as Record<string, unknown>;
          const payload = docDataToBackupPayload(raw);
          setCloudMeta({
            deviceLabel: payload.deviceLabel,
            updatedAtIso: extractTimestampIso(raw.updatedAt),
            counts: getBackupSummaryCounts(payload),
          });
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.GET, vaultPath);
          } catch {
            setSyncErrorHi('क्लाउड वॉल्ट स्थिति पढ़ने में अनुमति या नेटवर्क त्रुटि।');
          }
        }
      );
    };

    void initListener();

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [authReady, user, ensureUserAccountDoc]);

  const clearSyncMessages = useCallback(() => {
    setSyncNoticeHi(null);
    setSyncErrorHi(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setIsSigningIn(true);
    setSyncErrorHi(null);
    setSyncNoticeHi(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setSyncNoticeHi('Google खाते से सफलतापूर्वक लॉग-इन हो गया।');
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setSyncErrorHi('लॉग-इन विंडो बंद कर दी गई। पुनः प्रयास करें।');
      } else {
        setSyncErrorHi('Google लॉग-इन में समस्या आई। कृपया पॉप-अप अनुमति जाँचें।');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setSyncErrorHi(null);
    try {
      await signOut(auth);
      setCloudMeta(null);
      setSyncNoticeHi('क्लाउड खाते से लॉग-आउट कर दिया गया। आपका स्थानीय डेटा सुरक्षित है।');
    } catch {
      setSyncErrorHi('लॉग-आउट करते समय त्रुटि आई।');
    }
  }, []);

  const pushToCloud = useCallback(async (): Promise<boolean> => {
    if (!user) {
      setSyncErrorHi('क्लाउड सिंक के लिए पहले Google खाते से लॉग-इन करें।');
      return false;
    }
    setIsSyncing(true);
    setSyncErrorHi(null);
    setSyncNoticeHi(null);

    const vaultPath = `users/${user.uid}/vaults/main`;
    const vaultRef = doc(db, 'users', user.uid, 'vaults', 'main');

    try {
      await ensureUserAccountDoc(user);
      const localPayload = buildBackupPayloadFromLocal();
      let existingSnap;
      try {
        existingSnap = await getDoc(vaultRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, vaultPath);
      }

      if (!existingSnap.exists()) {
        try {
          await setDoc(vaultRef, {
            ownerId: user.uid,
            vaultVersion: VAULT_SCHEMA_VERSION,
            deviceLabel: localPayload.deviceLabel,
            activeProfileId: localPayload.activeProfileId,
            preferences: localPayload.preferences,
            profiles: localPayload.profiles,
            partnerProfiles: localPayload.partnerProfiles,
            sadhanaData: localPayload.sadhanaData,
            journalEntries: localPayload.journalEntries,
            dashaReflections: localPayload.dashaReflections,
            customVrats: localPayload.customVrats,
            babyNameShortlist: localPayload.babyNameShortlist,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, vaultPath);
        }
      } else {
        try {
          await updateDoc(vaultRef, {
            deviceLabel: localPayload.deviceLabel,
            activeProfileId: localPayload.activeProfileId,
            preferences: localPayload.preferences,
            profiles: localPayload.profiles,
            partnerProfiles: localPayload.partnerProfiles,
            sadhanaData: localPayload.sadhanaData,
            journalEntries: localPayload.journalEntries,
            dashaReflections: localPayload.dashaReflections,
            customVrats: localPayload.customVrats,
            babyNameShortlist: localPayload.babyNameShortlist,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, vaultPath);
        }
      }

      setLastSyncedAt(new Date().toISOString());
      setSyncNoticeHi(
        'आपकी सभी कुंडली प्रोफ़ाइल, साधना, दैनंदिनी और सेटिंग्स सुरक्षित क्लाउड में सहेज दी गईं।'
      );
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('Quota exceeded')) {
        setSyncErrorHi('क्लाउड कोटा सीमा पूर्ण हो गई है। कृपया कल पुनः प्रयास करें।');
      } else {
        setSyncErrorHi('क्लाउड में डेटा सहेजने में त्रुटि आई। कृपया पुनः प्रयास करें।');
      }
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [user, ensureUserAccountDoc]);

  const pullFromCloud = useCallback(async (): Promise<boolean> => {
    if (!user) {
      setSyncErrorHi('क्लाउड से पुनर्स्थापन के लिए पहले Google खाते से लॉग-इन करें।');
      return false;
    }
    setIsSyncing(true);
    setSyncErrorHi(null);
    setSyncNoticeHi(null);

    const vaultPath = `users/${user.uid}/vaults/main`;
    const vaultRef = doc(db, 'users', user.uid, 'vaults', 'main');

    try {
      await ensureUserAccountDoc(user);
      let snap;
      try {
        snap = await getDoc(vaultRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, vaultPath);
      }

      if (!snap.exists()) {
        setSyncErrorHi('क्लाउड में अभी कोई बैकअप उपलब्ध नहीं है। पहले "क्लाउड में सहेजें" चुनें।');
        return false;
      }

      const payload = docDataToBackupPayload(snap.data() as Record<string, unknown>);
      applyBackupPayloadToLocal(payload);
      setLastSyncedAt(new Date().toISOString());
      setSyncNoticeHi(
        'क्लाउड बैकअप सफलतापूर्वक पुनर्स्थापित हो गया। अद्यतन डेटा लागू करने हेतु पृष्ठ रीलोड हो रहा है…'
      );
      window.setTimeout(() => {
        window.location.reload();
      }, 900);
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('Quota exceeded')) {
        setSyncErrorHi('क्लाउड कोटा सीमा पूर्ण हो गई है। कृपया कल पुनः प्रयास करें।');
      } else {
        setSyncErrorHi('क्लाउड डेटा लाने में त्रुटि आई। कृपया पुनः प्रयास करें।');
      }
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, [user, ensureUserAccountDoc]);

  const value = useMemo<CloudSyncContextValue>(
    () => ({
      user,
      authReady,
      isSigningIn,
      isSyncing,
      lastSyncedAt,
      cloudMeta,
      syncNoticeHi,
      syncErrorHi,
      signInWithGoogle,
      signOutUser,
      pushToCloud,
      pullFromCloud,
      clearSyncMessages,
    }),
    [
      user,
      authReady,
      isSigningIn,
      isSyncing,
      lastSyncedAt,
      cloudMeta,
      syncNoticeHi,
      syncErrorHi,
      signInWithGoogle,
      signOutUser,
      pushToCloud,
      pullFromCloud,
      clearSyncMessages,
    ]
  );

  return (
    <CloudSyncContext.Provider value={value}>
      {children}
    </CloudSyncContext.Provider>
  );
};

export function useCloudSync(): CloudSyncContextValue {
  const ctx = useContext(CloudSyncContext);
  if (!ctx) {
    throw new Error('useCloudSync must be used inside CloudSyncProvider');
  }
  return ctx;
}
