import { useCallback, useEffect, useState } from 'react';

import { ApiError, isRetryableFailure } from '../../../lib/errors';
import { failureCopy } from '../../../lib/failure-copy';
import { useMe, useUpdateMe } from '../api/useMe';
import {
  checkDisplayName,
  displayNameOrFallback,
  isDirty,
} from '../services/display-name.service';

/**
 * Orchestration for the profile screen. **The screen's single import**
 * (Principle I): it composes the query hooks with the pure display-name rules and
 * owns the draft text.
 */
export function useProfile() {
  const me = useMe();
  const update = useUpdateMe();

  const stored = me.data?.displayName ?? null;
  const [draft, setDraft] = useState('');

  // Seeds the field from the cache, and re-seeds when the stored value changes
  // (another device, or a save landing). Keyed on `stored` rather than run once,
  // because the first render happens before the cached read resolves.
  useEffect(() => {
    setDraft(stored ?? '');
  }, [stored]);

  const local = checkDisplayName(draft);

  const save = useCallback(() => {
    if (!local.valid) {
      return;
    }
    update.mutate({ displayName: local.value });
  }, [local, update]);

  /**
   * Puts the field back to what the server holds.
   *
   * This is the visible half of constitution XIV: a write that failed changed
   * nothing, and the person can see that for themselves rather than being left
   * with a field that disagrees with the saved record.
   */
  const discard = useCallback(() => {
    setDraft(stored ?? '');
    update.reset();
  }, [stored, update]);

  const failure = update.error instanceof ApiError ? update.error : null;

  return {
    /** What the server holds. The heading reads this, never the draft — so a
     * failed save cannot leave the screen showing a value that was not stored. */
    displayName: displayNameOrFallback(stored),
    email: me.data?.email ?? '',

    draft,
    setDraft,

    /** Cache-first: `true` only when there is nothing cached to show yet. */
    isLoading: me.isPending,
    /** A background refresh over cached content. The screen must not blank out. */
    isRefreshing: me.isFetching && !me.isPending,

    isSaving: update.isPending,
    canSave: local.valid && isDirty(draft, stored) && !update.isPending,
    isDirty: isDirty(draft, stored),
    discard,
    save,

    /** Local rule, shown before any request is made. */
    fieldError: local.valid ? undefined : local.reason,

    /**
     * Server-side failure, with wording from the shared map (FR-024). Retry is
     * offered only where retrying could work — an offline save can, a rejected
     * value cannot (FR-025).
     */
    saveError: failure ? failureCopy(failure.code) : undefined,
    canRetry: isRetryableFailure(failure),

    /** Failure to read the profile at all, when nothing is cached. */
    loadError:
      me.error instanceof ApiError && !me.data
        ? failureCopy(me.error.code)
        : undefined,
    reload: me.refetch,
  };
}
