/**
 * Types for the virtual module produced by react-native-dotenv (see
 * babel.config.js). Values are inlined at bundle time from the selected .env.
 *
 * Typed as `string | undefined` on purpose: babel runs with
 * allowUndefined: true, so a key missing from .env really is undefined here.
 * env.ts is what turns that into a loud startup failure.
 *
 * Add a key here and to .env.example together, or it will read as undefined
 * with no type error.
 *
 * NAMED dotenv.d.ts, not env.d.ts, on purpose: a `foo.d.ts` sitting next to a
 * `foo.ts` is treated by TypeScript as that file's redundant declaration and
 * silently dropped from the program, so `@env` would not resolve.
 */
declare module '@env' {
  export const API_URL: string | undefined;
  export const APP_ENV: string | undefined;
  export const GOOGLE_WEB_CLIENT_ID: string | undefined;
}
