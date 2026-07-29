/**
 * Display-name rules, as a pure function. No React, no axios, no navigation —
 * this file is importable from a node-environment test (Principle I).
 *
 * **Why this exists when the backend validates too:** the server is the authority,
 * but a round trip to be told the name is too long is a poor experience and, when
 * the device is offline, the person gets a connectivity error for what is really a
 * typo. This gives immediate feedback; the server still decides.
 *
 * This is *not* a third duplication in the sense the constitution restricts: the
 * bound is part of the contract the app already generates types from, and nothing
 * computed is duplicated — there is no arithmetic here.
 */
export const DISPLAY_NAME_MAX = 80;

export type DisplayNameCheck =
  { valid: true; value: string | null } | { valid: false; reason: string };

/**
 * Validates and normalises what was typed.
 *
 * Empty input resolves to `null` — "no display name" — because a person clearing
 * the field means to remove the name, not to save an empty one. The backend
 * rejects a whitespace-only *string*, so the empty case is converted here rather
 * than sent.
 */
export function checkDisplayName(input: string): DisplayNameCheck {
  const trimmed = input.trim();

  if (trimmed.length === 0) {
    return { valid: true, value: null };
  }

  if (trimmed.length > DISPLAY_NAME_MAX) {
    return {
      valid: false,
      reason: `Use ${DISPLAY_NAME_MAX} characters or fewer.`,
    };
  }

  return { valid: true, value: trimmed };
}

/** What to show when no name is set. Never an empty heading. */
export function displayNameOrFallback(displayName: string | null): string {
  return displayName ?? 'No name set';
}

/** True when the typed value differs from what is stored, after normalising. */
export function isDirty(input: string, stored: string | null): boolean {
  const check = checkDisplayName(input);
  return check.valid ? check.value !== stored : true;
}
