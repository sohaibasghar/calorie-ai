module.exports = {
  preset: '@react-native/jest-preset',
  // The RN preset ships an allowlist of node_modules to transform. NativeWind's
  // runtime (react-native-css-interop) publishes untranspiled JSX, so without
  // adding it here jest fails with `SyntaxError: Unexpected token '<'` from
  // css-interop's doctor.native.js — which reads like a NativeWind bug and is
  // really a transform-scope one.
  transformIgnorePatterns: [
    'node_modules/(?!(?:@react-native|react-native|nativewind|react-native-css-interop|react-native-reanimated|@react-navigation|react-native-gesture-handler|react-native-screens|react-native-safe-area-context)/)',
  ],
};
