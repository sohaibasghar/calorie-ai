import { useCallback, useState } from 'react';

import { ApiError } from '../../../lib/errors';
import { failureCopy } from '../../../lib/failure-copy';
import { useAuthStore } from '../../../store/auth.store';
import { useGoogleSignIn, useLogin } from '../api/useAuthMutations';

export function useSignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signIn = useAuthStore(state => state.signIn);
  const login = useLogin();
  const google = useGoogleSignIn();

  /** Never rejects — see useSignUp for why. */
  const submit = useCallback(() => {
    login.mutate(
      { email, password },
      {
        // TanStack Query awaits an async onSuccess, so the keychain write
        // completes before the mutation settles.
        onSuccess: async session => {
          await signIn(session.tokens);
        },
      },
    );
  }, [email, password, login, signIn]);

  /**
   * Google sign-in. The device obtains an ID token and the server verifies it;
   * the token is the only thing the server trusts (research §3).
   *
   * Wired to the native module in T006, which is blocked on Google console
   * access. Until then the screen offers it and this reports it as unavailable
   * rather than failing obscurely.
   */
  const submitWithGoogle = useCallback(
    async (idToken: string) => {
      const session = await google.mutateAsync({ idToken });
      await signIn(session.tokens);
    },
    [google, signIn],
  );

  const failure =
    (login.error instanceof ApiError && login.error) ||
    (google.error instanceof ApiError && google.error) ||
    null;

  return {
    email,
    setEmail,
    password,
    setPassword,
    submit,
    submitWithGoogle,
    isSubmitting: login.isPending || google.isPending,
    /**
     * `identity_route_conflict` is the one failure that must name a route: the
     * person registered with a password and tapped Google (FR-008, SC-012). A
     * generic "sign-in failed" would leave them stuck, since retrying the same
     * button can never work.
     */
    routeConflict:
      failure?.code === 'identity_route_conflict' ? failure.message : undefined,
    formError:
      failure && failure.code !== 'identity_route_conflict'
        ? failureCopy(failure.code)
        : undefined,
  };
}
