// React Native / Expo autolinking overrides for the Android build.
//
// `react-native-reanimated` and `react-native-worklets` are pulled in transitively by
// `react-native-drawer-layout` (a dependency of expo-router), but JhariaWatch does not use
// the Drawer navigator or any Reanimated/worklet API. Excluding their Android native modules
// keeps the release build fast and avoids the deep CMake object paths that break ninja on
// Windows (MAX_PATH). JavaScript imports of those packages are already gone - see app/_layout.tsx.
module.exports = {
  dependencies: {
    'react-native-reanimated': {
      platforms: {
        android: null,
      },
    },
    'react-native-worklets': {
      platforms: {
        android: null,
      },
    },
  },
};
