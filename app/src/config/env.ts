import { API_URL, APP_ENV, GOOGLE_WEB_CLIENT_ID } from '@env';

import { readEnv } from './env.validation';

/**
 * The only place '@env' is imported. Everything else reads this object, so the
 * virtual module stays swappable and the values are validated exactly once.
 *
 * Validation runs at module load — importing this from the app entry point
 * means a misconfigured build fails immediately and visibly.
 */
export const env = readEnv({
  API_URL,
  APP_ENV,
  GOOGLE_WEB_CLIENT_ID,
});

export type { AppEnv, AppEnvName } from './env.validation';
export { APP_ENVS } from './env.validation';
