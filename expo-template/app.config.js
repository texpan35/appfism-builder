const fs = require("fs");
let runtime = {};
try {
  runtime = JSON.parse(fs.readFileSync("./runtime-config.json", "utf8"));
} catch (_) {}

const hasIcon = fs.existsSync("./assets/icon.png");
const hasSplash = fs.existsSync("./assets/splash.png");

module.exports = () => ({
  expo: {
    name: runtime.appName || "AppFism App",
    slug: (runtime.appName || "appfism-app").toLowerCase().replace(/[^a-z0-9]+/g, "-") || "appfism-app",
    version: "1.0.0",
    orientation: "portrait",
    ...(hasIcon ? { icon: "./assets/icon.png" } : {}),
    userInterfaceStyle: "automatic",
    ...(hasSplash
      ? {
          splash: {
            image: "./assets/splash.png",
            resizeMode: "contain",
            backgroundColor: runtime.primaryColor || "#0F172A",
          },
        }
      : {}),
    ios: {
      bundleIdentifier: runtime.packageName || "com.appfism.wrapper",
      buildNumber: String(Math.floor(Date.now() / 60000)),
      supportsTablet: true,
    },
    android: {
      package: runtime.packageName || "com.appfism.wrapper",
      versionCode: Math.floor(Date.now() / 60000),
      ...(hasIcon
        ? {
            adaptiveIcon: {
              foregroundImage: "./assets/icon.png",
              backgroundColor: runtime.primaryColor || "#0F172A",
            },
          }
        : {}),
    },
  },
});
