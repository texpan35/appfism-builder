import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const { downloadUrl } = await req.json();
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: cfg } = await sb.from("api_configurations").select("config").eq("provider", "appetize").eq("is_active", true).maybeSingle();
    const token = (cfg?.config as any)?.api_token || Deno.env.get("APPETIZE_API_TOKEN");
    if (!token) return new Response(JSON.stringify({ error: "Appetize API token bulunamadi" }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
    const appPlatform = String(downloadUrl).toLowerCase().includes(".ipa") ? "ios" : "android";
    const res = await fetch("https://api.appetize.io/v1/apps", {
      method: "POST",
      headers: { "Authorization": "Basic " + btoa(token + ":"), "Content-Type": "application/json" },
      body: JSON.stringify({ url: downloadUrl, platform: appPlatform })
    });
    const data = await res.json();
    if (!res.ok || !data?.publicKey) return new Response(JSON.stringify({ error: data?.message || JSON.stringify(data) }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
    return new Response(JSON.stringify({ publicKey: data.publicKey, previewUrl: "https://appetize.io/app/" + data.publicKey }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || "Hata" }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
