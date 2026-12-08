import type { ExpoConfig } from "expo/config";
import withReleaseSigning from "./plugins/release-signing.js";

const config: ExpoConfig = {
  name: "International mobility",
  slug: "pmi-mobility",
  version: "0.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  platforms: ["android"],
  // No over-the-air updates: releases ship as APKs built in CI.
  updates: { enabled: false },
  android: {
    package: "org.pmi.mobility",
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
};

export default (): ExpoConfig => withReleaseSigning(config);
