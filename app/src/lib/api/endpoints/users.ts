import { api } from '../client';
import type { components } from '../generated';

type Schemas = components['schemas'];

export type UserResponse = Schemas['UserResponseDto'];

export async function fetchMe(): Promise<UserResponse> {
  const { data } = await api.get<UserResponse>('/users/me');
  return data;
}

/**
 * Returns the saved record, so the caller replaces its cache with what the server
 * actually stored — the trimmed name, not the submitted one (FR-036).
 */
export async function updateMe(input: {
  displayName: string | null;
}): Promise<UserResponse> {
  const { data } = await api.patch<UserResponse>('/users/me', input);
  return data;
}
