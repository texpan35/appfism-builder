const fs = require("fs");
const path = require("path");
const cp = require("child_process");
module.exports = function(buildConfig) {
  const pkg = cp.execSync("find source_dir -maxdepth 3 -name package.json " + String.fromCharCode(124) + " head -1").toString().trim();
  if (pkg) {
    const pDir = path.dirname(pkg);
    console.log("Detected Expo/RN project:", pDir);
    cp.execSync("rm -rf node_modules android ios " + String.fromCharCode(38,38) + " cp -rf " + pDir + "/* .");
    if (fs.existsSync(pDir + "/.env")) fs.copyFileSync(pDir + "/.env", ".env");
    try {
      const aj = JSON.parse(fs.readFileSync("app.json", "utf8"));
      aj.expo = aj.expo || {};
      if (buildConfig.appName) aj.expo.name = buildConfig.appName;
      if (buildConfig.packageName) {
        aj.expo.ios = aj.expo.ios || {};
        aj.expo.ios.bundleIdentifier = buildConfig.packageName;
        aj.expo.android = aj.expo.android || {};
        aj.expo.android.package = buildConfig.packageName;
      }
      fs.writeFileSync("app.json", JSON.stringify(aj, null, 2));
    } catch (e) {}
  } else {
    const idx = cp.execSync("find source_dir -name index.html " + String.fromCharCode(124) + " head -1").toString().trim();
    if (idx) buildConfig.inlineHtml = fs.readFileSync(idx, "utf8");
  }
};