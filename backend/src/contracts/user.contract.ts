import { z } from 'zod';

/**
 * The public shape of a person. Note what is absent: no verified flag (FR-005),
 * and never a password hash or a token.
 */
export const userSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  displayName: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export type UserDto = z.infer<typeof userSchema>;

/**
 * Display name bounds are stated here once. Trimmed before validation so a name
 * of only spaces is rejected rather than stored.
 */
export const updateMeSchema = z.object({
  displayName: z.string().trim().min(1).max(80).nullable(),
});

export type UpdateMeDto = z.infer<typeof updateMeSchema>;
