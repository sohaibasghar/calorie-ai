/**
 * Native module mocks. Every library below reaches TurboModuleRegistry at import
 * time, which throws under jest because there is no native runtime — the error
 * reads as `Invariant Violation: TurboModuleRegistry.getEnforcing(...)`, exactly
 * as it does on a device built without the module.
 *
 * Mocked rather than avoided so App.tsx stays importable, which is the one thing
 * the smoke test is for: proving the provider tree composes.
 */

// Ships its own mock; must be required before anything imports the library.
require('react-native-gesture-handler/jestSetup');

// MMKV 4 is Nitro-based: `createMMKV` is the factory and `remove` replaced
// `delete`. An in-memory Map matches the synchronous contract the persister and
// appearance store depend on.
jest.mock('react-native-mmkv', () => {
  const store = new Map();
  return {
    createMMKV: () => ({
      set: (key, value) => store.set(key, value),
      getString: key => store.get(key),
      getBoolean: key => store.get(key),
      getNumber: key => store.get(key),
      contains: key => store.has(key),
      remove: key => store.delete(key),
      getAllKeys: () => [...store.keys()],
      clearAll: () => store.clear(),
    }),
  };
});

jest.mock('react-native-keychain', () => ({
  setGenericPassword: jest.fn(() => Promise.resolve(true)),
  getGenericPassword: jest.fn(() => Promise.resolve(false)),
  resetGenericPassword: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true })),
}));
