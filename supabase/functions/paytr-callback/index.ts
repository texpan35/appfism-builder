import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
  try {
    const form = await req.formData();
    const merchantOid = String(form.get("merchant_oid") || "");
    const status = String(form.get("status") || "");
    const totalAmount = String(form.get("total_amount") || "");
    const hash = String(form.get("hash") || "");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: gw } = await adminClient
      .from("payment_gateway_configs")
      .select("*")
      .eq("gateway", "paytr")
      .maybeSingle();

    const cfg = (gw?.is_test_mode ? gw?.sandbox_config : gw?.live_config) as any;
    const expectedHash = await hmacSha256Base64(
      cfg?.merchant_key || "",
      `${merchantOid}${cfg?.merchant_salt || ""}${status}${totalAmount}`
    );

    if (hash !== expectedHash) {
      return new Response("PAYTR notification failed: bad hash", { status: 400 });
    }

    const { data: tx } = await adminClient
      .from("payment_transactions")
      .select("*")
      .eq("reference_id", merchantOid)
      .maybeSingle();

    if (!tx) {
      return new Response("OK", { status: 200 });
    }

    // Mükerrer işlem engelleme
    if (tx.status === "completed") {
      return new Response("OK", { status: 200 });
    }

    if (status === "success") {
      await adminClient
        .from("payment_transactions")
        .update({ status: "completed", updated_at: new Date().toISOString() })
        .eq("id", tx.id);

      const meta = (tx.metadata as any) || {};
      if (tx.transaction_type === "credit_pack" && meta.item_id) {
        const { data: pack } = await adminClient
          .from("credit_packs")
          .select("credits")
          .eq("id", meta.item_id)
          .maybeSingle();

        if (pack?.credits) {
          const { data: uc } = await adminClient
            .from("user_credits")
            .select("*")
            .eq("user_id", tx.user_id)
            .maybeSingle();

          const newBonus = (uc?.bonus_credits || 0) + pack.credits;
          if (uc) {
            await adminClient
              .from("user_credits")
              .update({ bonus_credits: newBonus })
              .eq("user_id", tx.user_id);
          } else {
            await adminClient
              .from("user_credits")
              .insert({ user_id: tx.user_id, monthly_credits: 0, bonus_credits: newBonus });
          }
        }
      }
    } else {
      await adminClient
        .from("payment_transactions")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("id", tx.id);
    }

    return new Response("OK", { status: 200 });
  } catch {
    return new Response("OK", { status: 200 });
  }
});

