import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const getToken = async () => {
      const { data: cmCfg } = await adminClient
        .from("api_configurations")
        .select("config")
        .eq("provider", "codemagic")
        .eq("is_active", true)
        .limit(1);
      return (Deno.env.get("CODEMAGIC_API_TOKEN") || (cmCfg?.[0]?.config as any)?.api_token || "").trim();
    };

    const resolveSignedUrl = async (artifactUrl: string, cmTok: string) => {
      const r = await fetch(artifactUrl, {
        headers: { "x-auth-token": cmTok },
        redirect: "manual",
      });
      const loc = r.headers.get("location");
      if (loc && loc.startsWith("http")) return loc;
      return artifactUrl;
    };

    const reqUrl = new URL(req.url);
    const dlId = reqUrl.searchParams.get("download");

    if (req.method === "GET" && dlId) {
      const { data: b } = await adminClient
        .from("app_builds")
        .select("*")
        .eq("id", dlId)
        .single();

      if (!b?.cloud_build_id) {
        return new Response("Build not found", { status: 404 });
      }

      const cmTok = await getToken();
      const cmApiUrl = ["https:/", "api.codemagic.io", "builds", b.cloud_build_id].join("/");
      const cmRes = await fetch(cmApiUrl, { headers: { "x-auth-token": cmTok } });
      const cmJson = await cmRes.json();
      const arts = (cmJson?.build?.artefacts || cmJson?.artefacts || []).filter(
        (a: any) => a?.url && String(a.url).startsWith("http")
      );
      const preferred = String(b?.config?.buildFormat || "").toLowerCase();
      const picked =
        (preferred === "aab"
          ? arts.find((a: any) => String(a.name || a.url).endsWith(".aab"))
          : arts.find((a: any) => String(a.name || a.url).endsWith(".apk"))) ||
        arts.find((a: any) => String(a.name || a.url).endsWith(".ipa")) ||
        arts[0];

      if (!picked?.url) {
        return new Response("Artifact not found", { status: 404 });
      }

      const signedUrl = await resolveSignedUrl(picked.url, cmTok);
      return Response.redirect(signedUrl, 302);
    }

    const { buildId } = await req.json();
    if (!buildId) {
      return new Response(JSON.stringify({ error: "buildId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: build } = await adminClient
      .from("app_builds")
      .select("*")
      .eq("id", buildId)
      .single();

    if (!build || !build.cloud_build_id) {
      return new Response(JSON.stringify(build || {}), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cmTok = await getToken();
    const cmApiUrl = ["https:/", "api.codemagic.io", "builds", build.cloud_build_id].join("/");
    const cmRes = await fetch(cmApiUrl, { headers: { "x-auth-token": cmTok } });

    if (cmRes.ok) {
      const cmJson = await cmRes.json();
      const cmBuild = cmJson?.build || cmJson;
      const cmStatus = String(cmBuild?.status || "").toLowerCase();

      if (cmStatus === "finished" || cmStatus === "success") {
        const arts = (cmBuild?.artefacts || cmBuild?.artifacts || []).filter(
          (a: any) => a?.url && String(a.url).startsWith("http")
        );
        const preferred = String(build?.config?.buildFormat || "").toLowerCase();
        const picked =
          (preferred === "aab"
            ? arts.find((a: any) => String(a.name || a.url).endsWith(".aab"))
            : arts.find((a: any) => String(a.name || a.url).endsWith(".apk"))) ||
          arts.find((a: any) => String(a.name || a.url).endsWith(".ipa")) ||
          arts[0];

        if (picked?.url) {
          const proxyDownloadUrl = `${supabaseUrl}/functions/v1/cloud-build-status?download=${build.id}`;
          const ext = String(picked.name || picked.url).endsWith(".ipa") ? "ipa" : "apk";

          const updatePayload: Record<string, unknown> = {
            status: "complete",
            progress: 100,
            download_url: proxyDownloadUrl,
            file_size_bytes: picked.size || build.file_size_bytes || null,
            error_message: null,
            updated_at: new Date().toISOString(),
          };
          if (ext === "ipa") updatePayload.ipa_url = proxyDownloadUrl;
          else updatePayload.apk_url = proxyDownloadUrl;

          const { data: updated } = await adminClient
            .from("app_builds")
            .update(updatePayload)
            .eq("id", build.id)
            .select()
            .single();

          return new Response(JSON.stringify(updated || { ...build, ...updatePayload }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
    }

    return new Response(JSON.stringify(build), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
