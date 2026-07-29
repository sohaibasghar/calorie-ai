import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchMe,
  updateMe,
  type UserResponse,
} from '../../../lib/api/endpoints/users';
import { queryKeys } from '../../../lib/query/keys';

/**
 * Query layer only: fetch, cache, invalidate (Principle I). No business rules.
 */
export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: fetchMe });
}

export function useUpdateMe() {
  const client = useQueryClient();

  return useMutation<UserResponse, unknown, { displayName: string | null }>({
    mutationFn: updateMe,
    // setQueryData with the response rather than invalidate-and-refetch: the
    // server already returned the saved record, so a second round trip would only
    // add a window where the screen shows the old name.
    //
    // There is deliberately **no optimistic update**. Constitution XIV requires a
    // failed write to be visible and the display to revert to the stored value; an
    // optimistic write that is rolled back on failure looks identical to one that
    // succeeded and then mysteriously changed back.
    onSuccess: saved => client.setQueryData(queryKeys.me, saved),
  });
}
