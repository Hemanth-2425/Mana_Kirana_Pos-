import { INITIAL_STATE } from './seedData';
import {
  AppState,
  PrivacyMode,
  ShopProfile,
  ShopSession,
  VoiceOutputSettings,
} from './types';

export const LS_STATE_KEY = 'manakirana_state_v1';
export const LS_SESSION_KEY = 'manakirana_session_v1';
export const LS_SETUP_COMPLETE_KEY = 'manakirana_setup_complete';
export const LS_SETUP_PREFS_KEY = 'manakirana_setup_prefs_v1';

const IDB_NAME = 'ManaKiranaOfflineDB';
const IDB_STORE = 'shopState';
const IDB_RECORD_KEY = 'current';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type PersistedStateRecord = AppState & {
  _savedAt?: number;
};

export interface SetupPreferences {
  shopProfile: ShopProfile;
  voiceOutput: VoiceOutputSettings;
  privacyMode: PrivacyMode;
  completedAt: number;
}

export interface BootstrapDecision {
  isAutostart: boolean;
  hasLocalSavedData: boolean;
  hasLocalState: boolean;
  hasSetupFlag: boolean;
  initialSession: ShopSession;
  initialState: PersistedStateRecord;
  shouldAwaitIdbCheck: boolean;
}

function getBrowserStorage(override?: StorageLike | null): StorageLike | null {
  if (override !== undefined) return override;
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return null;
  }
  return localStorage;
}

export function isAutostartQuery(search?: string): boolean {
  const query =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
      ? window.location.search
      : '';
  if (!query) return false;
  return new URLSearchParams(query).get('autostart') === '1';
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function mergeStateWithDefaults(
  partial: Partial<PersistedStateRecord> | null | undefined,
  base: AppState = INITIAL_STATE
): PersistedStateRecord {
  if (!isPlainObject(partial)) {
    return { ...base };
  }
  const validItems = Array.isArray(partial.items)
    ? partial.items.filter(
        (item): item is AppState['items'][number] =>
          isPlainObject(item) &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.sellingPrice === 'number' &&
          Number.isFinite(item.sellingPrice) &&
          item.sellingPrice > 0 &&
          typeof item.stockQty === 'number' &&
          Number.isFinite(item.stockQty)
      )
    : [];
  const validUdhaar = Array.isArray(partial.udhaarAccounts)
    ? partial.udhaarAccounts.filter(
        (acc): acc is AppState['udhaarAccounts'][number] =>
          isPlainObject(acc) &&
          typeof acc.id === 'string' &&
          typeof acc.name === 'string' &&
          typeof acc.balance === 'number' &&
          Number.isFinite(acc.balance)
      )
    : null;
  const safeShopProfile = isPlainObject(partial.shopProfile) ? partial.shopProfile : {};
  const safeVoiceOutput = isPlainObject(partial.voiceOutput) ? partial.voiceOutput : {};

  return {
    ...base,
    ...partial,
    items: validItems.length > 0 ? validItems : base.items,
    udhaarAccounts: validUdhaar ?? base.udhaarAccounts,
    salesHistory: Array.isArray(partial.salesHistory)
      ? partial.salesHistory.filter((s) => isPlainObject(s))
      : base.salesHistory,
    dailySpends: Array.isArray(partial.dailySpends)
      ? partial.dailySpends.filter((s) => isPlainObject(s))
      : base.dailySpends,
    missingDemand: Array.isArray(partial.missingDemand)
      ? partial.missingDemand.filter((m) => isPlainObject(m))
      : base.missingDemand,
    activeBill: Array.isArray(partial.activeBill)
      ? partial.activeBill.filter((l) => isPlainObject(l))
      : base.activeBill,
    voiceLogs: Array.isArray(partial.voiceLogs)
      ? partial.voiceLogs.filter((l) => isPlainObject(l))
      : base.voiceLogs,
    shopProfile: {
      ...base.shopProfile,
      ...safeShopProfile,
    },
    voiceOutput: {
      ...base.voiceOutput,
      ...safeVoiceOutput,
    },
    lastVoiceStatus: partial.pendingDisambiguation ? 'disambiguate' : 'idle',
    _savedAt: typeof partial._savedAt === 'number' && Number.isFinite(partial._savedAt) ? partial._savedAt : undefined,
  };
}

function readJsonSafely<T>(storage: StorageLike | null, key: string): T | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Pure read-only startup detection. Inspects URL (?autostart=1) and existing
 * localStorage keys without writing or clearing any stored data.
 */
export function resolveInitialBootstrap(options?: {
  search?: string;
  storage?: StorageLike | null;
}): BootstrapDecision {
  const storage = getBrowserStorage(options?.storage);
  const autostart = isAutostartQuery(options?.search);

  let hasSetupFlag = false;
  try {
    hasSetupFlag = storage?.getItem(LS_SETUP_COMPLETE_KEY) === 'true';
  } catch {
    hasSetupFlag = false;
  }

  const savedPrefs = readJsonSafely<Partial<SetupPreferences>>(storage, LS_SETUP_PREFS_KEY);
  const savedSession = readJsonSafely<Partial<ShopSession>>(storage, LS_SESSION_KEY);
  const savedState = readJsonSafely<Partial<PersistedStateRecord>>(storage, LS_STATE_KEY);

  const hasLocalState = Boolean(
    savedState && Array.isArray(savedState.items) && savedState.items.length > 0
  );
  const hasSavedPrefs = Boolean(
    savedPrefs &&
      (savedPrefs.shopProfile?.shopName ||
        savedPrefs.shopProfile?.ownerName ||
        savedPrefs.voiceOutput?.outputLanguage)
  );
  const hasLoggedInSession = Boolean(savedSession?.isLoggedIn);

  const hasLocalSavedData =
    hasSetupFlag || hasLocalState || hasSavedPrefs || hasLoggedInSession;

  let initialState = mergeStateWithDefaults(hasLocalState ? savedState : null);

  // If setup preferences exist independently (or alongside state), ensure they are preserved
  if (savedPrefs && !hasLocalState) {
    initialState = {
      ...initialState,
      shopProfile: {
        ...initialState.shopProfile,
        ...(savedPrefs.shopProfile ?? {}),
      },
      voiceOutput: {
        ...initialState.voiceOutput,
        ...(savedPrefs.voiceOutput ?? {}),
      },
      privacyMode: savedPrefs.privacyMode ?? initialState.privacyMode,
    };
  }

  let initialSession: ShopSession;
  if (autostart) {
    initialSession = { isLoggedIn: true, hasCompletedSlides: true };
  } else if (hasLocalSavedData) {
    // Returning users go straight into the main dashboard
    initialSession = {
      isLoggedIn: true,
      hasCompletedSlides: hasSetupFlag
        ? true
        : savedSession?.hasCompletedSlides !== undefined
        ? Boolean(savedSession.hasCompletedSlides)
        : true,
    };
  } else {
    initialSession = { isLoggedIn: false, hasCompletedSlides: false };
  }

  return {
    isAutostart: autostart,
    hasLocalSavedData,
    hasLocalState,
    hasSetupFlag,
    initialSession,
    initialState,
    shouldAwaitIdbCheck: !autostart && !hasLocalSavedData,
  };
}

/**
 * Safely reconciles synchronous localStorage state with asynchronously hydrated
 * IndexedDB state. Never clobbers existing data with empty/default state.
 */
export function reconcileWithIndexedDB(
  localState: PersistedStateRecord,
  hasLocalState: boolean,
  idbState: PersistedStateRecord | null
): { state: PersistedStateRecord; hydratedFromIdb: boolean } {
  if (!idbState || !Array.isArray(idbState.items) || idbState.items.length === 0) {
    return { state: localState, hydratedFromIdb: false };
  }

  if (!hasLocalState) {
    return {
      state: mergeStateWithDefaults(idbState),
      hydratedFromIdb: true,
    };
  }

  const localTs = typeof localState._savedAt === 'number' ? localState._savedAt : 0;
  const idbTs = typeof idbState._savedAt === 'number' ? idbState._savedAt : 0;

  if (idbTs > localTs) {
    return {
      state: mergeStateWithDefaults(idbState, localState),
      hydratedFromIdb: true,
    };
  }

  return { state: localState, hydratedFromIdb: false };
}

function openKiranaDB(timeoutMs = 250): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      resolve(db);
    };

    const timer =
      typeof setTimeout !== 'undefined'
        ? setTimeout(() => finish(null), timeoutMs)
        : null;

    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        if (timer) clearTimeout(timer);
        finish(req.result);
      };
      req.onerror = () => {
        if (timer) clearTimeout(timer);
        finish(null);
      };
      req.onblocked = () => {
        if (timer) clearTimeout(timer);
        finish(null);
      };
    } catch {
      if (timer) clearTimeout(timer);
      finish(null);
    }
  });
}

export function loadStateSync(storageOverride?: StorageLike | null): AppState {
  const bootstrap = resolveInitialBootstrap({ storage: storageOverride });
  return bootstrap.initialState;
}

export async function loadStateFromIndexedDB(): Promise<PersistedStateRecord | null> {
  const db = await openKiranaDB(350);
  if (!db) return null;
  return new Promise((resolve) => {
    const done = (result: PersistedStateRecord | null) => {
      try {
        db.close();
      } catch {
        // ignore close errors
      }
      resolve(result);
    };
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_RECORD_KEY);
      req.onsuccess = () => {
        const val = req.result as Partial<PersistedStateRecord> | undefined;
        if (val && Array.isArray(val.items) && val.items.length > 0) {
          done(mergeStateWithDefaults(val));
        } else {
          done(null);
        }
      };
      req.onerror = () => done(null);
    } catch {
      done(null);
    }
  });
}

export function persistSetupPreferences(
  prefs: Omit<SetupPreferences, 'completedAt'>,
  storageOverride?: StorageLike | null
): void {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) return;
  try {
    const payload: SetupPreferences = {
      ...prefs,
      completedAt: Date.now(),
    };
    storage.setItem(LS_SETUP_COMPLETE_KEY, 'true');
    storage.setItem(LS_SETUP_PREFS_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function persistState(
  state: AppState,
  storageOverride?: StorageLike | null
): void {
  const storage = getBrowserStorage(storageOverride);
  try {
    const serializable: PersistedStateRecord = {
      ...state,
      lastVoiceStatus: state.pendingDisambiguation ? 'disambiguate' : 'idle',
      _savedAt: Date.now(),
    };
    storage?.setItem(LS_STATE_KEY, JSON.stringify(serializable));
    void openKiranaDB().then((db) => {
      if (!db) return;
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(serializable, IDB_RECORD_KEY);
        const closeDb = () => {
          try {
            db.close();
          } catch {
            // ignore
          }
        };
        tx.oncomplete = closeDb;
        tx.onerror = closeDb;
        tx.onabort = closeDb;
      } catch {
        try {
          db.close();
        } catch {
          // ignore
        }
      }
    });
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

export function loadSessionSync(storageOverride?: StorageLike | null): ShopSession {
  const bootstrap = resolveInitialBootstrap({ storage: storageOverride });
  return bootstrap.initialSession;
}

export function persistSession(
  session: ShopSession,
  storageOverride?: StorageLike | null
): void {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) return;
  try {
    storage.setItem(LS_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
}

export function clearSession(storageOverride?: StorageLike | null): void {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) return;
  try {
    storage.removeItem(LS_SESSION_KEY);
  } catch {
    // ignore
  }
}

/**
 * Intentionally clears all ManaKirana data from localStorage and IndexedDB.
 * Should ONLY be invoked when the user confirms "Reset App Data" in Settings.
 */
export async function resetAllPersistedData(
  storageOverride?: StorageLike | null
): Promise<void> {
  const storage = getBrowserStorage(storageOverride);
  if (storage) {
    try {
      storage.removeItem(LS_SETUP_COMPLETE_KEY);
      storage.removeItem(LS_SETUP_PREFS_KEY);
      storage.removeItem(LS_SESSION_KEY);
      storage.removeItem(LS_STATE_KEY);
    } catch {
      // ignore
    }
  }

  const db = await openKiranaDB(400);
  if (!db) return;

  await new Promise<void>((resolve) => {
    const done = () => {
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve();
    };
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = done;
      tx.onerror = done;
      tx.onabort = done;
    } catch {
      done();
    }
  });
}
