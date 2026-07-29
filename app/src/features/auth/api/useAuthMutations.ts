import { useMutation } from '@tanstack/react-query';

import {
  login,
  register,
  requestPasswordReset,
  resetPassword,
  signInWithGoogle,
  type SessionResponse,
} from '../../../lib/api/endpoints/auth';

/**
 * Query layer only: fetch, cache, invalidate (Principle I). No business rules and
 * no navigation — those belong to the feature hooks that compose these.
 */
export function useRegister() {
  return useMutation<
    SessionResponse,
    unknown,
    { email: string; password: string }
  >({
    mutationFn: register,
  });
}

export function useLogin() {
  return useMutation<
    SessionResponse,
    unknown,
    { email: string; password: string }
  >({
    mutationFn: login,
  });
}

export function useGoogleSignIn() {
  return useMutation<SessionResponse, unknown, { idToken: string }>({
    mutationFn: signInWithGoogle,
  });
}

export function useRequestPasswordReset() {
  return useMutation<void, unknown, { email: string }>({
    mutationFn: requestPasswordReset,
  });
}

export function useResetPassword() {
  return useMutation<void, unknown, { token: string; password: string }>({
    mutationFn: resetPassword,
  });
}
