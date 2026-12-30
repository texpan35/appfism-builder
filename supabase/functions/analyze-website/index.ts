const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const rawUrl = body.websiteUrl || body.url || "";
    const target = rawUrl.startsWith("http") ? rawUrl : "https://" + rawUrl;
    const u = new URL(target);
    const host = u.hostname.replace(/^www\./, "");
    let title = host.split(".")[0];
    title = title.charAt(0).toUpperCase() + title.slice(1);

    try {
      const res = await fetch(target, { headers: { "User-Agent": "Mozilla/5.0" } });
      const html = await res.text();
      const low = html.toLowerCase();
      const i1 = low.indexOf("<title>");
      const i2 = low.indexOf("</title>");
      if (i1 !== -1 && i2 > i1) {
        title = html.slice(i1 + 7, i2).split("|")[0].split("-")[0].trim().slice(0, 30);
      }
    } catch (_) {}

    const config = {
      appName: title || "My App",
      description: `${title} resmi mobil uygulaması`,
      appCategory: "business",
      primaryColor: "#0EA5E9",
      accentColor: "#6366F1",
      navigationStyle: "bottom_tabs",
      iconStyle: "rounded",
      splash_screen_style: "gradient",
      features: ["push-notifications", "offline-mode", "share", "pull-to-refresh"],
      navItems: [
        { label: "Ana Sayfa", icon: "Home", url: target },
        { label: "Keşfet", icon: "Compass", url: target },
        { label: "İletişim", icon: "Mail", url: target },
      ],
      detectedIcon: `${u.origin}/favicon.ico`,
    };

    return new Response(JSON.stringify({ success: true, config, ...config }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
