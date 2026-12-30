import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Globe, Sparkles, ArrowRight, Loader2, FileArchive, LayoutTemplate, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { analyzeWebsite } from "@/lib/api/analyze-website";
import { supabase } from "@/integrations/supabase/client";
import type { AppConfig } from "@/stores/useAppStore";

interface UrlInputStepProps { websiteUrl: string; onSubmit: (url: string) => void; onNext: () => void; isAnalyzing: boolean; setIsAnalyzing: (v: boolean) => void; updateConfig: (u: Partial<AppConfig>) => void; }

const TEMPLATES = [
  { id: "business-card", title: "Business Card", desc: "Firma tanitimi, hizmetler ve WhatsApp/Arama", color: "#0EA5E9" },
  { id: "restaurant-menu", title: "Restaurant Menu", desc: "Kategorili menu, fiyat listesi ve iletisim", color: "#F59E0B" },
  { id: "product-catalog", title: "Product Catalog", desc: "Urun vitrini, ozellikler ve hizli siparis", color: "#10B981" },
  ];

const UrlInputStep = ({ websiteUrl, onSubmit, onNext, isAnalyzing, setIsAnalyzing, updateConfig }: UrlInputStepProps) => {
  const [sourceMode, setSourceMode] = useState(() => new URLSearchParams(window.location.search).get("mode") || "url");
  const [url, setUrl] = useState(websiteUrl);
  const [zipAppName, setZipAppName] = useState("");
  const [zipFile, setZipFile] = useState(null as File | null);
  const [isUploading, setIsUploading] = useState(false);
  const fileRef = useRef(null as HTMLInputElement | null);
  const [tplId, setTplId] = useState("business-card");
  const [tplName, setTplName] = useState("");
  const [tplSub, setTplSub] = useState("");
  const [tplPhone, setTplPhone] = useState("");
  const [tplItems, setTplItems] = useState("Hizmet 1 - Aciklama\nHizmet 2 - Aciklama\nHizmet 3 - Aciklama");
  const { toast } = useToast();
  const handleAnalyze = async () => { let u = url.trim(); if (!u) return; if (!u.startsWith("http")) u = "https://" + u; setIsAnalyzing(true); try { const res: any = await analyzeWebsite(u); const c = res?.config || res; onSubmit(u); updateConfig({ websiteUrl: u, appName: c?.appName || "APPFISM App", primaryColor: c?.primaryColor || "#0EA5E9", accentColor: c?.accentColor || "#6366F1", appCategory: c?.appCategory || "business", description: c?.description || "", suggestedFeatures: c?.features || ["push-notifications", "offline-mode"], ...({ sourceType: "url" } as any) }); onNext(); } catch (e: any) { toast({ title: "Analiz Hatasi", description: e?.message || "Site analiz edilemedi", variant: "destructive" }); } finally { setIsAnalyzing(false); } };
  const handleZip = async () => { if (!zipFile) return toast({ title: "Dosya Secilmedi", variant: "destructive" }); setIsUploading(true); try { const path = "sources/" + Date.now() + "_" + zipFile.name.replace(/[^a-zA-Z0-9._-]/g, "_"); const { error } = await supabase.storage.from("app-builds").upload(path, zipFile, { upsert: true }); if (error) throw error; const { data } = supabase.storage.from("app-builds").getPublicUrl(path); onSubmit(data.publicUrl); updateConfig({ websiteUrl: data.publicUrl, appName: zipAppName.trim() || zipFile.name.replace(/\.(zip|html|htm)$/i, ""), primaryColor: "#0EA5E9", accentColor: "#6366F1", ...({ sourceType: zipFile.name.endsWith(".html") ? "html" : "zip", sourceArchiveUrl: data.publicUrl } as any) }); onNext(); } catch (e: any) { toast({ title: "Yukleme Hatasi", description: e?.message || "Dosya yuklenemedi", variant: "destructive" }); } finally { setIsUploading(false); } };
  const handleTpl = () => { if (!tplName.trim()) return toast({ title: "App Name Gerekli", variant: "destructive" }); const t = TEMPLATES.find(x => x.id === tplId) || TEMPLATES[0]; const vUrl = "https://appfism.com" + tplId; onSubmit(vUrl); updateConfig({ websiteUrl: vUrl, appName: tplName.trim(), primaryColor: t.color, accentColor: "#6366F1", description: tplSub.trim() || t.desc, ...({ sourceType: "template", templateId: tplId, templateData: { title: tplName.trim(), subtitle: tplSub.trim() || t.desc, phone: tplPhone.trim(), items: tplItems.split("\n").map(s => s.trim()).filter(Boolean) } } as any) }); onNext(); };
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2"><h2 className="text-2xl sm:text-3xl font-bold">Choose Your App Source</h2><p className="text-sm text-muted-foreground">Build your app from a website URL, HTML/ZIP bundle, or a no-code template.</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button type="button" onClick={() => setSourceMode("url")} className={"flex items-center justify-center gap-2 p-3.5 rounded-xl border-2 text-sm font-semibold " + (sourceMode === "url" ? "border-cyan-400 bg-cyan-500/15 text-cyan-300" : "border-border text-muted-foreground")}><Globe className="w-4 h-4" />Website URL</button>
        <button type="button" onClick={() => setSourceMode("zip")} className={"flex items-center justify-center gap-2 p-3.5 rounded-xl border-2 text-sm font-semibold " + (sourceMode === "zip" ? "border-purple-400 bg-purple-500/15 text-purple-300" : "border-border text-muted-foreground")}><FileArchive className="w-4 h-4" />Upload HTML / ZIP</button>
        <button type="button" onClick={() => setSourceMode("template")} className={"flex items-center justify-center gap-2 p-3.5 rounded-xl border-2 text-sm font-semibold " + (sourceMode === "template" ? "border-emerald-400 bg-emerald-500/15 text-emerald-300" : "border-border text-muted-foreground")}><LayoutTemplate className="w-4 h-4" />No-Code Template</button>
      </div>
      {sourceMode === "url" && (<div className="flex flex-col sm:flex-row gap-3"><div className="relative flex-1"><Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" /><Input placeholder="https://siteniz.com" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAnalyze()} className="pl-11 h-12 text-base" /></div><Button type="button" variant="hero" size="lg" onClick={handleAnalyze} disabled={isAnalyzing || !url.trim()} className="h-12 px-6 gap-2">{isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}Analyze & Continue<ArrowRight className="w-4 h-4" /></Button></div>)}
      {sourceMode === "zip" && (<div className="p-6 rounded-2xl border border-purple-400/40 bg-purple-500/5 space-y-4"><div className="space-y-2"><Label>App Name</Label><Input placeholder="Orn: Mini Oyun veya Hesaplayici" value={zipAppName} onChange={(e) => setZipAppName(e.target.value)} /></div><input ref={fileRef} type="file" accept=".zip,.html,.htm" className="hidden" onChange={(e) => setZipFile(e.target.files?.[0] || null)} /><div onClick={() => fileRef.current?.click()} className="border-2 border-dashed border-purple-400/40 rounded-xl p-8 text-center cursor-pointer space-y-2"><Upload className="w-8 h-8 text-purple-400 mx-auto" /><p className="text-sm font-semibold">{zipFile ? zipFile.name : "Click to select your .zip or .html file"}</p><p className="text-xs text-muted-foreground">Your app works completely offline.</p></div><div className="flex justify-end"><Button type="button" variant="hero" size="lg" onClick={handleZip} disabled={isUploading || !zipFile} className="gap-2">{isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}Upload Bundle & Continue</Button></div></div>)}
      {sourceMode === "template" && (<div className="p-6 rounded-2xl border border-emerald-400/40 bg-emerald-500/5 space-y-4"><div className="grid grid-cols-1 md:grid-cols-3 gap-3">{TEMPLATES.map(t => (<div key={t.id} onClick={() => setTplId(t.id)} className={"p-4 rounded-xl border-2 cursor-pointer " + (tplId === t.id ? "border-emerald-400 bg-emerald-500/15" : "border-border bg-card/60")}><div className="font-bold text-sm">{t.title}</div><p className="text-xs text-muted-foreground mt-1">{t.desc}</p></div>))}</div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><div className="space-y-2"><Label>Isletme / App Name</Label><Input value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="Orn: Lezzet Duragi" /></div><div className="space-y-2"><Label>Phone / WhatsApp</Label><Input value={tplPhone} onChange={(e) => setTplPhone(e.target.value)} placeholder="+90 555 000 00 00" /></div></div><div className="space-y-2"><Label>Short Description</Label><Input value={tplSub} onChange={(e) => setTplSub(e.target.value)} /></div><div className="space-y-2"><Label>Services / Menu / Product List (One per line)</Label><Textarea rows={4} value={tplItems} onChange={(e) => setTplItems(e.target.value)} /></div><div className="flex justify-end"><Button type="button" variant="hero" size="lg" onClick={handleTpl} className="gap-2">Continue with Template<ArrowRight className="w-4 h-4" /></Button></div></div>)}
    </div>
  );
};
export default UrlInputStep;