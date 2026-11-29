import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from './seedData';
import {
  LS_SESSION_KEY,
  LS_SETUP_COMPLETE_KEY,
  LS_SETUP_PREFS_KEY,
  LS_STATE_KEY,
  PersistedStateRecord,
  StorageLike,
  mergeStateWithDefaults,
  persistSession,
  persistSetupPreferences,
  persistState,
  reconcileWithIndexedDB,
  resetAllPersistedData,
  resolveInitialBootstrap,
} from './storage';

function createMemoryStorage(initial?: Record<string, string>): StorageLike & {
  dump: () => Record<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

test('First-time user with empty storage is routed to onboarding and storage is untouched', () => {
  const storage = createMemoryStorage();
  const boot = resolveInitialBootstrap({ search: '', storage });

  assert.equal(boot.isAutostart, false);
  assert.equal(boot.hasLocalSavedData, false);
  assert.equal(boot.hasSetupFlag, false);
  assert.equal(boot.initialSession.isLoggedIn, false);
  assert.equal(boot.shouldAwaitIdbCheck, true);
  // Read-only bootstrap must NEVER write default state on load
  assert.deepEqual(storage.dump(), {});
});

test('Persisting setup preferences routes returning users straight into main dashboard with saved profile & language', () => {
  const storage = createMemoryStorage();

  persistSetupPreferences(
    {
      shopProfile: {
        ownerName: 'Ravi Kumar',
        shopName: 'Ravi Kirana Mart',
        phone: '9876543210',
        area: 'Madhapur',
      },
      voiceOutput: {
        outputLanguage: 'hi-IN',
        voiceGender: 'male',
        speakingSpeed: 'brisk',
      },
      privacyMode: 'phone-only',
    },
    storage
  );

  assert.equal(storage.getItem(LS_SETUP_COMPLETE_KEY), 'true');

  const boot = resolveInitialBootstrap({ search: '', storage });
  assert.equal(boot.hasLocalSavedData, true);
  assert.equal(boot.hasSetupFlag, true);
  assert.equal(boot.initialSession.isLoggedIn, true);
  assert.equal(boot.initialSession.hasCompletedSlides, true);
  assert.equal(boot.shouldAwaitIdbCheck, false);
  assert.equal(boot.initialState.shopProfile.shopName, 'Ravi Kirana Mart');
  assert.equal(boot.initialState.voiceOutput.outputLanguage, 'hi-IN');
  assert.equal(boot.initialState.voiceOutput.voiceGender, 'male');
  assert.equal(boot.initialState.voiceOutput.speakingSpeed, 'brisk');
});

test('Existing saved shop state in localStorage (even without setup flag) bypasses onboarding without overwriting data', () => {
  const customState: PersistedStateRecord = {
    ...INITIAL_STATE,
    shopProfile: {
      ownerName: 'Meena Devi',
      shopName: 'Meena Provisions',
      phone: '9000112233',
      area: 'Warangal',
    },
    _savedAt: 1700000000000,
  };
  const storage = createMemoryStorage({
    [LS_STATE_KEY]: JSON.stringify(customState),
  });

  const boot = resolveInitialBootstrap({ search: '', storage });
  assert.equal(boot.hasLocalSavedData, true);
  assert.equal(boot.hasLocalState, true);
  assert.equal(boot.initialSession.isLoggedIn, true);
  assert.equal(boot.initialState.shopProfile.shopName, 'Meena Provisions');
});

test('Safe IndexedDB hydration recovers data when localStorage is empty and preserves newer timestamps', () => {
  const idbRecord: PersistedStateRecord = {
    ...INITIAL_STATE,
    shopProfile: {
      ownerName: 'Suresh Babu',
      shopName: 'Suresh Super Kirana',
      phone: '9123456789',
      area: 'Vijayawada',
    },
    voiceOutput: {
      outputLanguage: 'te-IN',
      voiceGender: 'male',
      speakingSpeed: 'normal',
    },
    _savedAt: 2000,
  };

  // Case 1: localStorage empty, IndexedDB has saved data -> recover from IDB
  const recovered = reconcileWithIndexedDB(INITIAL_STATE, false, idbRecord);
  assert.equal(recovered.hydratedFromIdb, true);
  assert.equal(recovered.state.shopProfile.shopName, 'Suresh Super Kirana');
  assert.equal(recovered.state.voiceOutput.outputLanguage, 'te-IN');

  // Case 2: localStorage is newer (timestamp 3000) than IndexedDB (2000) -> keep localStorage
  const newerLocal: PersistedStateRecord = {
    ...INITIAL_STATE,
    shopProfile: {
      ownerName: 'Suresh Babu',
      shopName: 'Updated Local Name',
      phone: '9123456789',
      area: 'Vijayawada',
    },
    _savedAt: 3000,
  };
  const keptLocal = reconcileWithIndexedDB(newerLocal, true, idbRecord);
  assert.equal(keptLocal.hydratedFromIdb, false);
  assert.equal(keptLocal.state.shopProfile.shopName, 'Updated Local Name');

  // Case 3: IndexedDB is newer (4000) than localStorage (3000) -> hydrate newer IDB
  const newerIdb: PersistedStateRecord = { ...idbRecord, _savedAt: 4000 };
  const upgraded = reconcileWithIndexedDB(newerLocal, true, newerIdb);
  assert.equal(upgraded.hydratedFromIdb, true);
  assert.equal(upgraded.state.shopProfile.shopName, 'Suresh Super Kirana');
});

test('?autostart=1 bypasses onboarding directly into live demo without corrupting empty storage', () => {
  const storage = createMemoryStorage();
  const boot = resolveInitialBootstrap({ search: '?autostart=1', storage });

  assert.equal(boot.isAutostart, true);
  assert.equal(boot.initialSession.isLoggedIn, true);
  assert.equal(boot.initialSession.hasCompletedSlides, true);
  assert.equal(boot.hasLocalSavedData, false);
  assert.equal(boot.shouldAwaitIdbCheck, false);
  assert.ok(boot.initialState.items.length > 0);
  assert.deepEqual(storage.dump(), {});
});

test('Intentional resetAllPersistedData clears all keys and returns next load to first-time onboarding', async () => {
  const storage = createMemoryStorage();
  persistSetupPreferences(
    {
      shopProfile: INITIAL_STATE.shopProfile,
      voiceOutput: INITIAL_STATE.voiceOutput,
      privacyMode: 'phone-only',
    },
    storage
  );
  persistState(INITIAL_STATE, storage);
  persistSession({ isLoggedIn: true, hasCompletedSlides: true }, storage);

  assert.ok(storage.getItem(LS_SETUP_COMPLETE_KEY));
  assert.ok(storage.getItem(LS_SETUP_PREFS_KEY));
  assert.ok(storage.getItem(LS_STATE_KEY));
  assert.ok(storage.getItem(LS_SESSION_KEY));

  await resetAllPersistedData(storage);

  assert.equal(storage.getItem(LS_SETUP_COMPLETE_KEY), null);
  assert.equal(storage.getItem(LS_SETUP_PREFS_KEY), null);
  assert.equal(storage.getItem(LS_STATE_KEY), null);
  assert.equal(storage.getItem(LS_SESSION_KEY), null);

  const bootAfterReset = resolveInitialBootstrap({ search: '', storage });
  assert.equal(bootAfterReset.hasLocalSavedData, false);
  assert.equal(bootAfterReset.initialSession.isLoggedIn, false);
});

test('Corrupted localStorage payloads recover cleanly without crashing or propagating NaN prices', () => {
  const storage = createMemoryStorage({
    [LS_STATE_KEY]: '{not-valid-json',
    [LS_SESSION_KEY]: 'null',
  });
  const boot = resolveInitialBootstrap({ search: '', storage });
  assert.equal(boot.hasLocalState, false);
  assert.ok(boot.initialState.items.length > 0);

  const merged = mergeStateWithDefaults({
    items: [
      null as unknown as (typeof INITIAL_STATE.items)[number],
      { ...INITIAL_STATE.items[0], sellingPrice: 0 },
    ],
    shopProfile: 'corrupt-string' as unknown as typeof INITIAL_STATE.shopProfile,
    voiceOutput: [] as unknown as typeof INITIAL_STATE.voiceOutput,
    _savedAt: Number.NaN,
  });
  assert.equal(merged.items.length, INITIAL_STATE.items.length);
  assert.equal(merged.shopProfile.shopName, INITIAL_STATE.shopProfile.shopName);
  assert.equal(merged.voiceOutput.outputLanguage, INITIAL_STATE.voiceOutput.outputLanguage);
  assert.equal(merged._savedAt, undefined);
});

