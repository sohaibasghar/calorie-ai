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
 * Display name bounds, stated once and read by both the schema below and
 * `UsersService.normaliseDisplayName`, so the boundary check and the invariant
 * cannot disagree.
 */
export const DISPLAY_NAME_MAX = 80;

/**
 * Trimmed before validation, so a name of only spaces is rejected rather than
 * stored. `nullable` is how a name is cleared; the field is required so a PATCH
 * with an empty body is a validation failure rather than a silent no-op.
 */
export const updateMeSchema = z.object({
  displayName: z.string().trim().min(1).max(DISPLAY_NAME_MAX).nullable(),
});

export type UpdateMeDto = z.infer<typeof updateMeSchema>;
