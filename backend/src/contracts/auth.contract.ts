import { z } from 'zod';

import { userSchema } from './user.contract';

/**
 * Password policy, defined once. 12 characters with no composition requirement
 * (spec Assumptions): length beats forced symbols, which mostly produce
 * `Password1!` and a sticky note.
 */
export const PASSWORD_MIN_LENGTH = 12;

export const passwordSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `Use at least ${PASSWORD_MIN_LENGTH} characters. Length matters more than symbols.`,
  )
  .max(256);

/** Lower-cased at the boundary so every downstream lookup compares like for like. */
export const emailSchema = z.email().max(320).toLowerCase();

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

export const googleSignInSchema = z.object({
  idToken: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const logoutSchema = refreshSchema;

export const resetRequestSchema = z.object({
  email: emailSchema,
});

export const resetSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
});

export const tokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  accessExpiresAt: z.iso.datetime({ offset: true }),
});

export const sessionSchema = z.object({
  user: userSchema,
  tokens: tokensSchema,
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type GoogleSignInDto = z.infer<typeof googleSignInSchema>;
export type RefreshDto = z.infer<typeof refreshSchema>;
export type ResetRequestDto = z.infer<typeof resetRequestSchema>;
export type ResetDto = z.infer<typeof resetSchema>;
export type TokensDto = z.infer<typeof tokensSchema>;
export type SessionDto = z.infer<typeof sessionSchema>;
