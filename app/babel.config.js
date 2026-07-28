module.exports = {
  presets: [
    'module:@react-native/babel-preset',
    // NativeWind's JSX transform. Must come after the RN preset.
    'nativewind/babel',
  ],
  plugins: [
    [
      'module:react-native-dotenv',
      {
        moduleName: '@env',
        // Pick the file per build: ENVFILE=.env.staging npm run android
        path: process.env.ENVFILE || '.env',
        // Values are inlined at bundle time. A missing key becomes undefined
        // here and is caught by src/config/env.ts at startup with a readable
        // error — so typecheck, lint and jest never require a .env to exist.
        allowUndefined: true,
      },
    ],
    // react-native-reanimated's plugin MUST be listed last. Anything after it
    // is not processed, which shows up as animations silently not running.
    'react-native-reanimated/plugin',
  ],
};
