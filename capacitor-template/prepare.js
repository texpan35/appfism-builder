const fs = require("fs");
const path = require("path");
const cp = require("child_process");

function ensureValidPng1024(filePath) {
  try {
    if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 100) return false;
    const outPng = filePath + ".clean.png";
    cp.execSync(`sips -s format png -z 1024 1024 "${filePath}" --out "${outPng}"`, { stdio: "ignore" });
    if (!fs.existsSync(outPng) || fs.statSync(outPng).size < 500) return false;
    cp.execSync(`sips -s formatOptions normal "${outPng}" --out "${filePath}"`, { stdio: "ignore" });
    try { fs.unlinkSync(outPng); } catch (_) {}
    return fs.existsSync(filePath) && fs.statSync(filePath).size > 500;
  } catch (_) {
    return false;
  }
}

async function fetchToFile(url, dest) {
  try {
    if (!url || !url.startsWith("http")) return false;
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
    const base = new URL(websiteUrl);
    const candidates = [];
    try {
      const res = await fetch(websiteUrl, { redirect: "follow" });
      if (res.ok) {
        const html = await res.text();
        const patterns = [
          /<link[^>]+rel=["'][^"']*apple-touch-icon[^"']*["'][^>]+href=["']([^"']+)["']/gi,
          /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*apple-touch-icon[^"']*["']/gi,
          /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi,
          /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/gi,
          /<img[^>]+src=["']([^"']*(?:logo|icon|brand)[^"']*\.(?:png|jpg|jpeg|webp))["']/gi,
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
      }
    } catch (_) {}

    candidates.push(new URL("/apple-touch-icon.png", base).href);
    candidates.push(new URL("/logo.png", base).href);
    candidates.push(`https://google.com{base.hostname}&sz=512`);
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

(async () => {
  const u = process.env.SUPABASE_URL;
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const b = process.env.BUILD_ID;

  let cfg = {
    appName: process.env.APP_NAME || "AppFism App",
    packageName: process.env.BUNDLE_ID || process.env.PACKAGE_NAME || "com.appfism.wrapper",
    websiteUrl: process.env.WEBSITE_URL || "https://appfism.com",
    primaryColor: process.env.PRIMARY_COLOR || "#0F172A",
  };

  fs.mkdirSync("assets", { recursive: true });
  fs.mkdirSync("www", { recursive: true });
  const destIcon = path.resolve("assets/icon.png");

  if (u && k && b) {
    const res = await fetch(`${u}/rest/v1/app_builds?id=eq.${b}&select=*`, {
      headers: { apikey: k, Authorization: `Bearer ${k}` },
    });
    if (res.ok) {
      const rows = await res.json();
      if (rows && rows[0]) {
        const row = rows[0];
        const rc = row.config || {};
        cfg = {
          ...cfg,
          ...rc,
          appName: row.app_name || cfg.appName,
          packageName: row.package_name || cfg.packageName,
          websiteUrl: row.website_url || cfg.websiteUrl,
        };
        if (rc.customIcon) {
          await fetchToFile(rc.customIcon, destIcon);
          ensureValidPng1024(destIcon);
        }
        if (rc.customSplashScreen) await fetchToFile(rc.customSplashScreen, path.resolve("assets/splash.png"));
        if (rc.sourceArchiveUrl && (rc.sourceType === "html" || rc.sourceType === "zip")) {
          if (await fetchToFile(rc.sourceArchiveUrl, "source_pkg")) {
            if (rc.sourceType === "html") {
              fs.writeFileSync("www/index.html", fs.readFileSync("source_pkg", "utf8"));
              cfg.useLocalHtml = true;
            } else {
              try {
                cp.execSync("mkdir -p source_dir && unzip -o source_pkg -d source_dir");
                const foundIcon = cp
                  .execSync("find source_dir -maxdepth 4 \\( -iname '*icon*.png' -o -iname '*logo*.png' -o -iname 'apple-touch-icon*' \\) | head -1")
                  .toString()
                  .trim();
                if (!fs.existsSync(destIcon) && foundIcon && fs.existsSync(foundIcon)) {
                  fs.copyFileSync(foundIcon, destIcon);
                  ensureValidPng1024(destIcon);
                }
              } catch (_) {}
            }
          }
        }
        if (rc.storePublish && rc.storeKeyJson) {
          const sk = typeof rc.storeKeyJson === "string" ? JSON.parse(rc.storeKeyJson) : rc.storeKeyJson;
          if (sk.private_key && sk.key_id && sk.issuer_id) {
            fs.writeFileSync("../asc_key.p8", sk.private_key);
            fs.writeFileSync("../asc_meta.json", JSON.stringify({ key_id: sk.key_id, issuer_id: sk.issuer_id }));
          }
          fs.writeFileSync("../store_key.json", JSON.stringify(sk));
        }
      }
    }
  }

  if (!fs.existsSync(destIcon) || fs.statSync(destIcon).size < 500) {
    await resolveSiteLogo(cfg.websiteUrl, destIcon);
  }

  if (fs.existsSync(destIcon)) {
    fs.mkdirSync("resources", { recursive: true });
    fs.copyFileSync(destIcon, path.resolve("resources/icon.png"));
  }

  let allowHost = "*";
  try {
    allowHost = new URL(cfg.websiteUrl).hostname;
  } catch (_) {}

  const capConfig = {
    appId: cfg.packageName,
    appName: cfg.appName,
    webDir: "www",
    bundledWebRuntime: false,
    backgroundColor: cfg.primaryColor || "#0F172A",
    ...(cfg.useLocalHtml
      ? {}
      : {
          server: {
            url: cfg.websiteUrl,
            cleartext: true,
            allowNavigation: [allowHost, "*." + allowHost],
          },
        }),
    ios: {
      contentInset: "automatic",
      scrollEnabled: true,
      allowsLinkPreview: false,
    },
    android: {
      allowMixedContent: true,
    },
  };

  fs.writeFileSync("capacitor.config.json", JSON.stringify(capConfig, null, 2));
  console.log("Capacitor config hazir:", cfg.appName, cfg.packageName, cfg.websiteUrl);
})();
