const fs = require("fs");
const path = require("path");
const cp = require("child_process");

function ensureValidPng1024(filePath) {
  try {
    if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 100) return false;
    cp.execSync(`sips -s format png -z 1024 1024 "${filePath}" --out "${filePath}"`, { stdio: "ignore" });
    return fs.existsSync(filePath) && fs.statSync(filePath).size > 200;
  } catch (_) {
    return fs.existsSync(filePath) && fs.statSync(filePath).size > 200;
  }
}

async function fetchToFile(url, dest) {
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 100) return false;
    fs.writeFileSync(dest, buf);
    return true;
  } catch (_) {
    return false;
  }
}

async function resolveSiteLogo(websiteUrl, destIcon) {
  if (!websiteUrl || !websiteUrl.startsWith("http")) return false;
  try {
    const res = await fetch(websiteUrl, { redirect: "follow" });
    if (!res.ok) return false;
    const html = await res.text();
    const base = new URL(res.url || websiteUrl);
    const candidates = [];

    const patterns = [
      /<link[^>]+rel=["'][^"']*apple-touch-icon[^"']*["'][^>]+href=["']([^"']+)["']/gi,
      /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*apple-touch-icon[^"']*["']/gi,
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi,
      /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/gi,
      /<img[^>]+(?:class|id|alt)=["'][^"']*logo[^"']*["'][^>]+src=["']([^"']+)["']/gi,
    ];

    for (const rx of patterns) {
      let m;
      while ((m = rx.exec(html)) !== null) {
        try {
          const abs = new URL(m[1], base).href;
          if (!abs.startsWith("data:") && !candidates.includes(abs)) candidates.push(abs);
        } catch (_) {}
      }
    }
    candidates.push(new URL("/apple-touch-icon.png", base).href);
    candidates.push(new URL("/favicon.ico", base).href);

    for (const u of candidates) {
      const tmp = destIcon + ".tmp";
      if (await fetchToFile(u, tmp)) {
        if (ensureValidPng1024(tmp)) {
          fs.renameSync(tmp, destIcon);
          console.log("Site logosu cekildi ve 1024x1024 PNG yapildi:", u);
          return true;
        }
        try { fs.unlinkSync(tmp); } catch (_) {}
      }
    }
  } catch (e) {
    console.log("Site logo cekme hatasi:", e.message);
  }
  return false;
}

module.exports = async function (buildConfig) {
  fs.mkdirSync("assets", { recursive: true });
  const destIcon = path.resolve("assets/icon.png");

  if (fs.existsSync("source_dir")) {
    const pkg = cp.execSync("find source_dir -maxdepth 3 -name package.json | head -1").toString().trim();
    let isExpoOrRn = false;
    if (pkg) {
      try {
        const pj = JSON.parse(fs.readFileSync(pkg, "utf8"));
        const deps = { ...(pj.dependencies || {}), ...(pj.devDependencies || {}) };
        isExpoOrRn = Boolean(deps.expo || deps["react-native"]);
      } catch (_) {}
    }

    if (pkg && isExpoOrRn) {
      const pDir = path.dirname(pkg);
      console.log("Detected Expo/RN project:", pDir);
      cp.execSync("rm -rf node_modules android ios && cp -rf " + pDir + "/* .");
      if (fs.existsSync(pDir + "/.env")) fs.copyFileSync(pDir + "/.env", ".env");
    } else {
      console.log("Web/HTML source detected — preserving AppFism Expo wrapper");
    }

    if (!fs.existsSync(destIcon)) {
      const foundIcon = cp
        .execSync("find source_dir -maxdepth 4 \\( -iname '*icon*.png' -o -iname '*logo*.png' -o -iname 'apple-touch-icon*' \\) | head -1")
        .toString()
        .trim();
      if (foundIcon && fs.existsSync(foundIcon)) {
        fs.copyFileSync(foundIcon, destIcon);
        ensureValidPng1024(destIcon);
        console.log("ZIP icinden ikon alindi:", foundIcon);
      }
    }
  }

  if (!fs.existsSync(destIcon) || !ensureValidPng1024(destIcon)) {
    await resolveSiteLogo(buildConfig.websiteUrl, destIcon);
  }
    if (!fs.existsSync(destIcon) || !ensureValidPng1024(destIcon)) {
    await resolveSiteLogo(buildConfig.websiteUrl, destIcon);
  }

  const hasIcon = fs.existsSync(destIcon);
  const appJson = {
    expo: {
      name: buildConfig.appName || "AppFism App",
      slug: (buildConfig.appName || "appfism-app").toLowerCase().replace(/[^a-z0-9]+/g, "-") || "appfism-app",
      version: "1.0.0",
      orientation: "portrait",
      ...(hasIcon ? { icon: "./assets/icon.png" } : {}),
      ios: {
        bundleIdentifier: buildConfig.packageName || "com.appfism.wrapper",
        buildNumber: String(Math.floor(Date.now() / 60000)),
        supportsTablet: true,
        infoPlist: {
          NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
        },
      },
      android: {
        package: buildConfig.packageName || "com.appfism.wrapper",
        versionCode: Math.floor(Date.now() / 60000),
      },
    },
  };
  fs.writeFileSync("app.json", JSON.stringify(appJson, null, 2));
};

};
