module.exports = {
  preset: '@react-native/jest-preset',
  // Native module mocks — see jest.setup.js for why each is needed.
  setupFiles: ['<rootDir>/jest.setup.js'],
  // NativeWind's stylesheet is compiled by metro, not jest. Without this, any
  // test that imports App.tsx dies on `SyntaxError: Invalid or unexpected token`
  // at global.css line 1.
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest.css-stub.js',
  },
  // The RN preset ships an allowlist of node_modules to transform. NativeWind's
  // runtime (react-native-css-interop) publishes untranspiled JSX, so without
  // adding it here jest fails with `SyntaxError: Unexpected token '<'` from
  // css-interop's doctor.native.js — which reads like a NativeWind bug and is
  // really a transform-scope one.
  transformIgnorePatterns: [
    'node_modules/(?!(?:@react-native|react-native|nativewind|react-native-css-interop|react-native-reanimated|@react-navigation|react-native-gesture-handler|react-native-screens|react-native-safe-area-context)/)',
  ],
};
