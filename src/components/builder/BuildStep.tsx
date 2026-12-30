import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Rocket, Smartphone, Apple, CheckCircle2, Loader2, Download, AlertCircle, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const BuildStep = ({ config, onBack }: { config: any; onBack: () => void }) => {
  const [selectedPlatform, setSelectedPlatform] = useState("android");
  const [androidFormat, setAndroidFormat] = useState("apk");
  const [bundleId, setBundleId] = useState("com.appfism.mobile");
    const [isBuilding, setIsBuilding] = useState(false);
  const [activeBuildId, setActiveBuildId] = useState(null as string | null);
  const [buildStatus, setBuildStatus] = useState("idle");
  const [downloadUrl, setDownloadUrl] = useState(null as string | null);
  const [errorMsg, setErrorMsg] = useState(null as string | null);
  const [previewUrl, setPreviewUrl] = useState(null as string | null);
  const [isTestingDevice, setIsTestingDevice] = useState(false);
  useEffect(() => { if (config?.websiteUrl) { try { const h = new URL(config.websiteUrl.startsWith("http") ? config.websiteUrl : "https://" + config.websiteUrl).hostname.replace(/^www\./, ""); setBundleId(h.split(".").reverse().join(".") + ".app"); } catch {} } }, [config?.websiteUrl]);
  const handleTestOnDevice = async () => { if (!activeBuildId || !downloadUrl) return; if (previewUrl) { window.open(previewUrl, "_blank"); return; } setIsTestingDevice(true); try { const { data, error } = await supabase.functions.invoke("appetize-upload", { body: { buildId: activeBuildId, downloadUrl, platform: selectedPlatform } }); if (error || data?.error) throw new Error(data?.error || error?.message || "Hata"); if (data?.previewUrl) { setPreviewUrl(data.previewUrl); window.open(data.previewUrl, "_blank"); } } catch (e: any) { toast.error(e?.message || "Appetize hatasi"); } finally { setIsTestingDevice(false); } };
  useEffect(() => { if (!activeBuildId) return; const t = setInterval(async () => { const { data: fn } = await supabase.functions.invoke("cloud-build-status", { body: { buildId: activeBuildId } }); const d = fn || (await supabase.from("app_builds").select("*").eq("id", activeBuildId).single()).data; if (d) { setBuildStatus(d.status || "building"); if (["complete","completed","success"].includes(d.status)) { setDownloadUrl(d.download_url || d.apk_url || d.ipa_url || null); setIsBuilding(false); clearInterval(t); toast.success("Derleme tamamlandi!"); } else if (["failed","error"].includes(d.status)) { setErrorMsg(d.error_message || "Derleme hatasi"); setIsBuilding(false); clearInterval(t); } } }, 5000); return () => clearInterval(t); }, [activeBuildId]);
  const handleStartBuild = async () => { if (!config.websiteUrl) return toast.error("URL gerekli"); setIsBuilding(true); setErrorMsg(null); setDownloadUrl(null); setPreviewUrl(null); setBuildStatus("queued"); const bp = { websiteUrl: config.websiteUrl, appName: config.appName || "APPFISM App", packageName: bundleId, platform: selectedPlatform, buildFormat: selectedPlatform === "android" ? androidFormat : "ipa", primaryColor: config.primaryColor || "#06B6D4", accentColor: config.accentColor || "#6366F1", navigationStyle: "bottom-tabs", navItems: config.customNavItems || [], features: config.suggestedFeatures || [], storeReady: true,   };
  };
    return (
  <div className="space-y-6">
      <div className="text-center space-y-2">
        <Badge variant="outline" className="border-cyan-400/50 text-cyan-300">APPFISM Cloud Build</Badge>
        <h2 className="text-2xl sm:text-3xl font-bold">Build Your Native App</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card onClick={() => setSelectedPlatform("android")} className={"p-5 cursor-pointer border-2 " + (selectedPlatform === "android" ? "border-cyan-400 bg-cyan-500/10" : "border-border")}>
          <div className="flex items-center justify-between mb-2"><div className="flex items-center gap-2"><Smartphone className="w-6 h-6 text-cyan-400" /><span className="font-bold text-lg">Android</span></div>{selectedPlatform === "android" && <CheckCircle2 className="w-5 h-5 text-cyan-400" />}</div>
          <p className="text-xs text-muted-foreground">APK (Direct Install) or AAB (Google Play Store).</p>
        </Card>
        <Card onClick={() => setSelectedPlatform("ios")} className={"p-5 cursor-pointer border-2 " + (selectedPlatform === "ios" ? "border-purple-400 bg-purple-500/10" : "border-border")}>
          <div className="flex items-center justify-between mb-2"><div className="flex items-center gap-2"><Apple className="w-6 h-6 text-purple-400" /><span className="font-bold text-lg">iOS (iPhone ve iPad)</span></div>{selectedPlatform === "ios" && <CheckCircle2 className="w-5 h-5 text-purple-400" />}</div>
          <p className="text-xs text-muted-foreground">IPA build for App Store Connect and TestFlight.</p>
        </Card>
      </div>
      <Card className="p-6 space-y-4 bg-card/80 border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2"><Label>Package Name / Bundle ID</Label><Input value={bundleId} onChange={(e) => setBundleId(e.target.value)} /></div>
          <div className="space-y-2"><Label>Output Format</Label>{selectedPlatform === "android" ? (<div className="flex gap-2"><Button type="button" variant={androidFormat === "apk" ? "default" : "outline"} className="flex-1" onClick={() => setAndroidFormat("apk")}>APK</Button><Button type="button" variant={androidFormat === "aab" ? "default" : "outline"} className="flex-1" onClick={() => setAndroidFormat("aab")}>AAB</Button></div>) : (<Button type="button" className="w-full bg-purple-600 text-white">IPA (App Store ve TestFlight)</Button>)}</div>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs text-muted-foreground"><span>Source: <strong className="text-foreground">{config.websiteUrl}</strong></span><span>Engine: <strong className="text-cyan-400">APPFISM Native Engine</strong></span></div>
      </Card>
      {isBuilding && (<Card className="p-6 border-cyan-400/40 bg-cyan-500/10 text-center space-y-2"><Loader2 className="w-8 h-8 text-cyan-400 animate-spin mx-auto" /><h3 className="font-semibold">Building on Cloud Server ({buildStatus})...</h3></Card>)}
      {errorMsg && (<Card className="p-4 border-destructive/50 bg-destructive/10 text-xs text-destructive">{errorMsg}</Card>)}
      {downloadUrl && (<Card className="p-6 border-emerald-400/50 bg-emerald-500/10"><div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center"><div className="md:col-span-2 space-y-4"><h3 className="font-bold text-lg">Your App is Ready!</h3><div className="flex flex-wrap gap-3"><Button asChild size="lg" className="gap-2 bg-emerald-500 text-slate-950 font-bold"><a href={downloadUrl} target="_blank" rel="noopener noreferrer"><Download className="w-4 h-4" />Download Package<ExternalLink className="w-3.5 h-3.5" /></a></Button><Button type="button" size="lg" variant="outline" onClick={handleTestOnDevice} disabled={isTestingDevice} className="gap-2 border-cyan-400/60"><Smartphone className="w-4 h-4 text-cyan-400" />{selectedPlatform === "ios" ? "Test on Live iPhone Simulator" : "Test on Live Android Simulator"}</Button></div></div><div className="flex flex-col items-center p-3 rounded-xl bg-white text-slate-900 mx-auto"><img src={"https://qrserver.com" + encodeURIComponent(downloadUrl)} alt="QR" className="w-32 h-32" /><span className="text-[11px] font-semibold mt-1">Scan to Install on Phone</span></div></div></Card>)}
      <div className="flex items-center justify-between pt-4"><Button type="button" variant="outline" onClick={onBack} disabled={isBuilding} className="gap-2"><ArrowLeft className="w-4 h-4" />Go Back</Button><Button type="button" variant="hero" size="lg" onClick={handleStartBuild} disabled={isBuilding} className="gap-2"><Rocket className="w-4 h-4" />Build Native App</Button></div>
    </div>
  );
};
export default BuildStep;