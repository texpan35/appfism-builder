import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function hmacSha256Base64(key: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

Deno.Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization")!;

    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Oturum bulunamadı" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: gw } = await adminClient
      .from("payment_gateway_configs")
      .select("*")
      .eq("gateway", "paytr")
      .maybeSingle();

    if (!gw || !gw.is_enabled) {
      return new Response(JSON.stringify({ error: "PayTR ödeme sistemi şu anda aktif değil" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cfg = (gw.is_test_mode ? gw.sandbox_config : gw.live_config) as any;
    const merchantId = cfg?.merchant_id;
    const merchantKey = cfg?.merchant_key;
    const merchantSalt = cfg?.merchant_salt;

    if (!merchantId || !merchantKey || !merchantSalt) {
      return new Response(JSON.stringify({ error: "PayTR mağaza bilgileri eksik" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { amount, itemName, itemType, itemId, userPhone, userAddress } = await req.json();
    const paymentAmount = Math.round(Number(amount) * 100); // Kuruş cinsinden
    const merchantOid = `APPFISM${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const userIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const email = user.email || "musteri@appfism.com";
    const userName = user.user_metadata?.display_name || email.split("@")[0];
    const basket = btoa(JSON.stringify([[itemName || "AppFism Paket", String(amount), 1]]));
    const noInstallment = "0";
    const maxInstallment = "0";
    const currency = "TL";
    const testMode = gw.is_test_mode ? "1" : "0";
    const origin = req.headers.get("origin") || "https://appfism.com";

    const hashStr = `${merchantId}${userIp}${merchantOid}${email}${paymentAmount}${basket}${noInstallment}${maxInstallment}${currency}${testMode}`;
    const paytrToken = await hmacSha256Base64(merchantKey, hashStr + merchantSalt);

    // Kaydı beklemede olarak işle
    await adminClient.from("payment_transactions").insert({
      user_id: user.id,
      amount: Number(amount),
      currency: "TRY",
      payment_method: "card",
      status: "pending",
      transaction_type: itemType || "credit_pack",
      reference_id: merchantOid,
      metadata: { gateway: "paytr", item_id: itemId, item_name: itemName },
    });

    const formData = new URLSearchParams({
      merchant_id: merchantId,
      user_ip: userIp,
      merchant_oid: merchantOid,
      email,
      payment_amount: String(paymentAmount),
      paytr_token: paytrToken,
      user_basket: basket,
      debug_on: testMode,
      no_installment: noInstallment,
      max_installment: maxInstallment,
      user_name: userName,
      user_address: userAddress || "Türkiye",
      user_phone: userPhone || "05000000000",
      merchant_ok_url: `${origin}/dashboard?payment=success`,
      merchant_fail_url: `${origin}/dashboard?payment=failed`,
      timeout_limit: "30",
      currency,
      test_mode: testMode,
    });

    const paytrRes = await fetch("https://paytr.com", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData.toString(),
    });
    const paytrJson = await paytrRes.json();

    if (paytrJson.status !== "success") {
      throw new Error(paytrJson.reason || "PayTR token alınamadı");
    }

    return new Response(
      JSON.stringify({
        token: paytrJson.token,
        iframeUrl: `https://paytr.com{paytrJson.token}`,
        merchantOid,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || "PayTR hatası" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

