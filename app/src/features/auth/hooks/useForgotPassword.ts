import { useCallback, useState } from 'react';

import { ApiError } from '../../../lib/errors';
import { failureCopy } from '../../../lib/failure-copy';
import { useRequestPasswordReset } from '../api/useAuthMutations';

export function useForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const request = useRequestPasswordReset();

  /** Never rejects — see useSignUp for why. */
  const submit = useCallback(() => {
    request.mutate({ email }, { onSuccess: () => setSent(true) });
  }, [email, request]);

  const failure = request.error instanceof ApiError ? request.error : null;

  return {
    email,
    setEmail,
    submit,
    isSubmitting: request.isPending,
    /**
     * True once the request completed. Deliberately does NOT mean an account
     * exists — the endpoint responds identically either way (FR-010), so the
     * confirmation copy must not imply one was found.
     */
    sent,
    formError: failure ? failureCopy(failure.code) : undefined,
  };
}
