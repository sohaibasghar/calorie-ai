/**
 * Query keys in one place.
 *
 * Written as `as const` tuples rather than assembled inline at each call site: a
 * key typed by hand in a hook and again in an invalidation is the standard way a
 * mutation silently stops refreshing a screen — the two strings differ and
 * nothing errors.
 */
export const queryKeys = {
  me: ['me'] as const,
};
