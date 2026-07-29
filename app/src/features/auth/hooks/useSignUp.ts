import { useCallback, useState } from 'react';

import { ApiError } from '../../../lib/errors';
import { failureCopy } from '../../../lib/failure-copy';
import { useAuthStore } from '../../../store/auth.store';
import { useRegister } from '../api/useAuthMutations';

/**
 * Orchestration: composes the query hook with the auth store and owns the local
 * form state. **The screen's single import** (Principle I).
 */
export function useSignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signIn = useAuthStore(state => state.signIn);
  const register = useRegister();

  /**
   * Fire-and-forget by design. `mutate` (not `mutateAsync`) never rejects, so the
   * screen can pass this straight to onPress with no floating promise and no
   * error swallowed in a catch — failures arrive through the fields below.
   */
  const submit = useCallback(() => {
    register.mutate(
      { email, password },
      {
        // TanStack Query awaits an async onSuccess, so the keychain write
        // completes before the mutation settles.
        onSuccess: async session => {
          await signIn(session.tokens);
        },
      },
    );
  }, [email, password, register, signIn]);

  const failure = register.error instanceof ApiError ? register.error : null;

  return {
    email,
    setEmail,
    password,
    setPassword,
    submit,
    isSubmitting: register.isPending,
    /**
     * Field-scoped messages, so the person is told which input to fix rather than
     * given a banner they have to interpret (FR-002, FR-009).
     *
     * Wording comes from `failureCopy`, not from `failure.message`: the code is
     * the contract, the words are ours (FR-024).
     */
    emailError:
      failure?.code === 'email_already_registered'
        ? failureCopy(failure.code)
        : undefined,
    passwordError:
      failure?.code === 'password_too_weak'
        ? failureCopy(failure.code)
        : undefined,
    formError:
      failure &&
      failure.code !== 'email_already_registered' &&
      failure.code !== 'password_too_weak'
        ? failureCopy(failure.code)
        : undefined,
  };
}
