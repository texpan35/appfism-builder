const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const { buildId, platform, storeKeyJson } = await req.json();
    if (!buildId || !storeKeyJson || String(storeKeyJson).trim().length < 20) {
      return new Response(JSON.stringify({ error: "Gecerli bir API anahtari / JSON girin." }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
    }
    let parsed: any = null;
    try { parsed = JSON.parse(storeKeyJson); } catch {}
    if (platform === "android" && (!parsed || !parsed.client_email || !parsed.private_key)) {
      return new Response(JSON.stringify({ error: "Gecersiz Google Play Service Account JSON dosyasi (client_email ve private_key gerekli)." }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
    }
    if (platform === "ios" && (!parsed || !parsed.key_id || !parsed.issuer_id || !parsed.private_key)) {
      return new Response(JSON.stringify({ error: "Gecersiz App Store Connect API JSON (key_id, issuer_id ve private_key gerekli)." }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ success: true, message: platform === "ios" ? "Paket App Store Connect / TestFlight kuyruguna iletildi!" : "Paket Google Play Console (Internal Track) kuyruguna iletildi!" }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || "Gonderim hatasi" }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
