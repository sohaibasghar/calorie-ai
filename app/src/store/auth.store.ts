import { create } from 'zustand';

import { connectSession } from '../lib/api/client';
import {
  clearSession,
  readSession,
  saveSession,
  type StoredSession,
} from '../lib/storage/keychain';

/**
 * Exactly three states, per FR-015. Not a boolean: a boolean gives a visible
 * sign-in flash on every cold start, because "not yet known" and "signed out"
 * become the same value.
 */
export type AuthStatus = 'restoring' | 'authenticated' | 'anonymous';

type AuthState = {
  status: AuthStatus;
  accessToken: string | null;
  refreshToken: string | null;

  /** Reads the keychain once at launch and resolves the three-state status. */
  restore: () => Promise<void>;
  signIn: (session: StoredSession) => Promise<void>;
  signOut: () => Promise<void>;
};

/**
 * Client state only (Principle II). Holds the session and the launch status —
 * never server data, which belongs to TanStack Query.
 *
 * The store itself is not persisted. It is hydrated from the keychain on every
 * cold start, which is what keeps `restoring` honest: there is no serialised
 * `authenticated` that could be restored while the tokens are actually gone.
 */
export const useAuthStore = create<AuthState>(set => ({
  status: 'restoring',
  accessToken: null,
  refreshToken: null,

  restore: async () => {
    const stored = await readSession();
    if (stored) {
      set({
        status: 'authenticated',
        accessToken: stored.accessToken,
        refreshToken: stored.refreshToken,
      });
      return;
    }
    set({ status: 'anonymous', accessToken: null, refreshToken: null });
  },

  signIn: async session => {
    await saveSession(session);
    set({
      status: 'authenticated',
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    });
  },

  signOut: async () => {
    // Cleared regardless of what the server says. Sign-out is the person's
    // intent, and a failed network call must not leave credentials on the
    // device (FR-016).
    await clearSession();
    set({ status: 'anonymous', accessToken: null, refreshToken: null });
  },
}));

/**
 * Gives the API client its handles on the session.
 *
 * The client cannot import this store — that would be a cycle — so the wiring is
 * pushed in from here at startup. Call once, before the first request.
 */
export function connectAuthToApiClient(): void {
  connectSession({
    getAccessToken: () => useAuthStore.getState().accessToken,
    getRefreshToken: () => useAuthStore.getState().refreshToken,
    onRefreshed: async tokens => {
      await saveSession(tokens);
      useAuthStore.setState({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
    },
    onSessionLost: async () => {
      await useAuthStore.getState().signOut();
    },
  });
}
