import { readEnv, type RawEnv } from './env.validation';

const valid = (): RawEnv => ({
  API_URL: 'https://staging.api.calorieai.app',
  APP_ENV: 'staging',
  GOOGLE_WEB_CLIENT_ID: 'client-id.apps.googleusercontent.com',
});

describe('readEnv', () => {
  it('maps a complete environment to a typed object', () => {
    expect(readEnv(valid())).toEqual({
      apiUrl: 'https://staging.api.calorieai.app',
      appEnv: 'staging',
      googleWebClientId: 'client-id.apps.googleusercontent.com',
      isProduction: false,
    });
  });

  it('flags production only for APP_ENV=production', () => {
    expect(readEnv({ ...valid(), APP_ENV: 'production' }).isProduction).toBe(
      true,
    );
    expect(readEnv({ ...valid(), APP_ENV: 'development' }).isProduction).toBe(
      false,
    );
  });

  it('trims surrounding whitespace', () => {
    expect(readEnv({ ...valid(), API_URL: '  https://a.test  ' }).apiUrl).toBe(
      'https://a.test',
    );
  });

  it('names each missing key', () => {
    expect(() => readEnv({ ...valid(), API_URL: undefined })).toThrow(
      /API_URL/,
    );
    expect(() => readEnv({ ...valid(), APP_ENV: undefined })).toThrow(
      /APP_ENV/,
    );
    expect(() =>
      readEnv({ ...valid(), GOOGLE_WEB_CLIENT_ID: undefined }),
    ).toThrow(/GOOGLE_WEB_CLIENT_ID/);
  });

  it('treats an empty or whitespace-only value as missing', () => {
    expect(() => readEnv({ ...valid(), API_URL: '' })).toThrow(/API_URL/);
    expect(() => readEnv({ ...valid(), API_URL: '   ' })).toThrow(/API_URL/);
  });

  it('rejects a non-http API_URL', () => {
    expect(() => readEnv({ ...valid(), API_URL: 'ftp://a.test' })).toThrow(
      /http\(s\) URL/,
    );
    expect(() => readEnv({ ...valid(), API_URL: 'api.calorieai.app' })).toThrow(
      /http\(s\) URL/,
    );
  });

  it('rejects an unknown APP_ENV', () => {
    expect(() => readEnv({ ...valid(), APP_ENV: 'prod' })).toThrow(
      /development \| staging \| production/,
    );
  });

  it('reports every problem at once, not just the first', () => {
    expect(() =>
      readEnv({
        API_URL: undefined,
        APP_ENV: undefined,
        GOOGLE_WEB_CLIENT_ID: undefined,
      }),
    ).toThrow(/API_URL[\s\S]*APP_ENV[\s\S]*GOOGLE_WEB_CLIENT_ID/);
  });

  it('tells the reader to reset the bundler cache', () => {
    expect(() => readEnv({ ...valid(), API_URL: undefined })).toThrow(
      /reset-cache/,
    );
  });
});
