// Babel config required to enable NativeWind (Tailwind for React Native).
// `babel-preset-expo` already bundles the Reanimated/worklets transform and
// reads the React Compiler flag from app.json, so we only add NativeWind on top.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
