// Controls what counts as "native" for the runtime fingerprint
// (runtimeVersion policy "fingerprint"). Changing this file itself changes
// the fingerprint => next push builds a new APK.
/** @type {import('expo/fingerprint').Config} */
const config = {
  sourceSkips: [
    // Expo defaults (listing sourceSkips replaces them, so repeat them here):
    'PackageJsonAndroidAndIosScriptsIfNotContainRun',
    'ExpoConfigVersions',
    'ExpoConfigRuntimeVersionIfString',
    'EasJson',
    'Easignore',
    'AutolinkingConfigPaths',
    // npm scripts and .gitignore don't affect the native app (CNG, no android/ folder).
    'PackageJsonScriptsAll',
    'GitIgnore',
    // The `extra` section is JS-only data.
    'ExpoConfigExtraSection',
  ],
};
module.exports = config;
