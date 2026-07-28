/**
 * Pure validation for the app's build-time environment. No imports at all —
 * deliberately not importing '@env' so this file (and its tests) run without a
 * .env present, and so the same function can be exercised with fixtures.
 *
 * Constitution Principle XIII: nothing secret is listed here. These three
 * values ship inside the bundle and must be safe to read out of a decompiled
 * APK. Provider keys, signing secrets and LLM credentials stay in backend/.
 */
export const APP_ENVS = ['development', 'staging', 'production'] as const;

export type AppEnvName = (typeof APP_ENVS)[number];

/**
 * Every key the app reads. Kept as a value, not just a type, so a test can
 * assert .env.example and dotenv.d.ts have not drifted from it.
 */
export const ENV_KEYS = ['API_URL', 'APP_ENV', 'GOOGLE_WEB_CLIENT_ID'] as const;

export type RawEnv = {
  [K in (typeof ENV_KEYS)[number]]: string | undefined;
};

export type AppEnv = {
  apiUrl: string;
  appEnv: AppEnvName;
  googleWebClientId: string;
  isProduction: boolean;
};

function isAppEnvName(value: string): value is AppEnvName {
  return (APP_ENVS as readonly string[]).includes(value);
}

/**
 * Throws listing every problem at once. Called at module load from env.ts, so a
 * misconfigured build fails on launch rather than on the first request.
 */
export function readEnv(raw: RawEnv): AppEnv {
  const problems: string[] = [];

  const apiUrl = raw.API_URL?.trim();
  if (!apiUrl) {
    problems.push('API_URL is missing');
  } else if (!/^https?:\/\/\S+$/.test(apiUrl)) {
    problems.push(`API_URL must be an http(s) URL, got "${apiUrl}"`);
  }

  const appEnv = raw.APP_ENV?.trim();
  if (!appEnv) {
    problems.push('APP_ENV is missing');
  } else if (!isAppEnvName(appEnv)) {
    problems.push(
      `APP_ENV must be one of ${APP_ENVS.join(' | ')}, got "${appEnv}"`,
    );
  }

  const googleWebClientId = raw.GOOGLE_WEB_CLIENT_ID?.trim();
  if (!googleWebClientId) {
    problems.push('GOOGLE_WEB_CLIENT_ID is missing');
  }

  if (problems.length > 0) {
    throw new Error(
      `Invalid app environment:\n${problems.map(p => `  - ${p}`).join('\n')}\n\n` +
        'Copy app/.env.example to app/.env and fill in the missing values, ' +
        'then restart Metro with --reset-cache (env values are inlined at ' +
        'bundle time, so a running bundler will keep serving the old ones).',
    );
  }

  // Narrowed by the checks above; `problems.length === 0` guarantees all set.
  return {
    apiUrl: apiUrl as string,
    appEnv: appEnv as AppEnvName,
    googleWebClientId: googleWebClientId as string,
    isProduction: appEnv === 'production',
  };
}
