// Expo config plugin, loaded by app.config.ts as CommonJS (Expo's config loader does not compile TypeScript plugins).
const { withAppBuildGradle } = require("expo/config-plugins");

const MARKER = "PMI_UPLOAD_STORE_FILE";

const releaseSigningConfig = `        release {
            storeFile System.getenv('PMI_UPLOAD_STORE_FILE') ? file(System.getenv('PMI_UPLOAD_STORE_FILE')) : null
            storePassword System.getenv('PMI_UPLOAD_STORE_PASSWORD')
            keyAlias System.getenv('PMI_UPLOAD_KEY_ALIAS')
            keyPassword System.getenv('PMI_UPLOAD_KEY_PASSWORD')
        }
`;

/**
 * Signs release builds with the keystore named by PMI_UPLOAD_* environment variables (set in CI
 * from secrets), and with the debug key when they are absent, for local release builds.
 * @param {string} buildGradle contents of android/app/build.gradle
 * @returns {string}
 */
function addReleaseSigning(buildGradle) {
  if (buildGradle.includes(MARKER)) return buildGradle;

  const signingConfigs = /(signingConfigs \{\n)/;
  const releaseSigning = /(release \{\n(?:\s*\/\/.*\n)*\s*)signingConfig signingConfigs\.debug/;
  if (!signingConfigs.test(buildGradle) || !releaseSigning.test(buildGradle)) {
    throw new Error("release-signing: app/build.gradle no longer matches the Expo template");
  }

  return buildGradle
    .replace(signingConfigs, `$1${releaseSigningConfig}`)
    .replace(
      releaseSigning,
      "$1signingConfig System.getenv('PMI_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );
}

/** @type {import("expo/config-plugins").ConfigPlugin} */
const withReleaseSigning = (config) =>
  withAppBuildGradle(config, (modConfig) => {
    modConfig.modResults.contents = addReleaseSigning(modConfig.modResults.contents);
    return modConfig;
  });

module.exports = withReleaseSigning;
module.exports.addReleaseSigning = addReleaseSigning;
