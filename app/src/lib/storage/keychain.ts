import * as Keychain from 'react-native-keychain';

/**
 * Session material only, in the OS-protected credential store — Keychain on iOS,
 * Keystore-backed on Android (FR-014).
 *
 * Deliberately not MMKV: a refresh token in general application storage is
 * readable from a device backup far more easily than one in the platform store.
 */
const SERVICE = 'com.calorieai.session';

export type StoredSession = {
  accessToken: string;
  refreshToken: string;
};

export async function saveSession(session: StoredSession): Promise<void> {
  await Keychain.setGenericPassword(session.accessToken, session.refreshToken, {
    service: SERVICE,
  });
}

export async function readSession(): Promise<StoredSession | null> {
  const stored = await Keychain.getGenericPassword({ service: SERVICE });
  if (!stored) {
    return null;
  }

  // Both values must be present. A partially written entry would otherwise
  // resolve to `authenticated` with blank tokens, putting the person in the
  // signed-in shell where every request 401s — the session self-heals on the
  // first refresh failure, but they should never have seen the shell at all
  // (FR-015, FR-019).
  if (!stored.username || !stored.password) {
    return null;
  }

  return { accessToken: stored.username, refreshToken: stored.password };
}

/**
 * Called on sign-out and on terminal session failure. Must succeed even when
 * nothing is stored, so sign-out stays idempotent (FR-016).
 */
export async function clearSession(): Promise<void> {
  await Keychain.resetGenericPassword({ service: SERVICE });
}
