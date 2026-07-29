import { api } from '../client';
import type { components } from '../generated';

/**
 * Typed endpoint functions.
 *
 * Types come from `generated.ts`, which is produced from the backend's emitted
 * `openapi.json` (Principle VI). Nothing here is hand-written as a mirror of the
 * server's shapes — a mirror type compiles fine while being wrong.
 */
type Schemas = components['schemas'];

export type SessionResponse = Schemas['SessionResponseDto'];
export type TokensResponse = Schemas['TokensResponseDto'];
export type User = SessionResponse['user'];

export async function register(input: {
  email: string;
  password: string;
}): Promise<SessionResponse> {
  const { data } = await api.post<SessionResponse>('/auth/register', input);
  return data;
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<SessionResponse> {
  const { data } = await api.post<SessionResponse>('/auth/login', input);
  return data;
}

export async function signInWithGoogle(input: {
  idToken: string;
}): Promise<SessionResponse> {
  const { data } = await api.post<SessionResponse>('/auth/google', input);
  return data;
}

export async function logout(input: { refreshToken: string }): Promise<void> {
  await api.post('/auth/logout', input);
}

/**
 * Always resolves for a well-formed address, whether or not it is registered
 * (FR-010). The app must not present the outcome as confirmation that an account
 * exists.
 */
export async function requestPasswordReset(input: {
  email: string;
}): Promise<void> {
  await api.post('/auth/password/reset-request', input);
}

export async function resetPassword(input: {
  token: string;
  password: string;
}): Promise<void> {
  await api.post('/auth/password/reset', input);
}
