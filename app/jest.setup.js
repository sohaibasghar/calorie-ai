/**
 * Native module mocks. Every library below reaches TurboModuleRegistry at import
 * time, which throws under jest because there is no native runtime — the error
 * reads as `Invariant Violation: TurboModuleRegistry.getEnforcing(...)`, exactly
 * as it does on a device built without the module.
 *
 * These exist for future unit tests that touch storage, connectivity or an
 * animated component — not for a whole-app render test.
 *
 * The React Native template's `__tests__/App.test.tsx` was deleted rather than
 * kept alive here. Rendering App requires mocking gesture-handler, reanimated,
 * worklets, MMKV, keychain, netinfo and the compiled stylesheet — at which point
 * the assertion is "a tree of stubs renders", which is not worth the maintenance:
 * each new native dependency broke it again (drawer-layout, then worklets, then
 * MMKV's Nitro internals).
 *
 * Constitution 3.0.0 makes each feature's quickstart.md, walked on a real device,
 * the verification of record. That is where "the app launches and the shell works"
 * is actually checked.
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

// Reanimated 4 delegates worklets to react-native-worklets, which reaches for a
// native module at import time. The chain that pulls it in is not obvious:
// @react-navigation/drawer → react-native-drawer-layout → reanimated → worklets.
// Reanimated ships its own mock for exactly this.
jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);

// Reanimated's own mock still leaves worklets reaching for its native module, so
// the module itself is stubbed to the surface reanimated's mock touches.
jest.mock('react-native-worklets', () => ({
  createWorkletRuntime: () => ({}),
  runOnJS: fn => fn,
  runOnUI: fn => fn,
  isWorkletFunction: () => false,
  createSerializable: value => value,
  executeOnUIRuntimeSync: fn => fn,
  WorkletsModule: {},
}));

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true })),
}));
