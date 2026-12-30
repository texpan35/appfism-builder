import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, CheckCircle2, Sparkles, Smartphone, FileArchive, LayoutTemplate } from "lucide-react";

const HeroSection = () => {
  const [siteUrl, setSiteUrl] = useState("");
  const navigate = useNavigate();
  const handleStart = (e: React.FormEvent) => { e.preventDefault(); const clean = siteUrl.trim(); navigate(clean ? "/builder?url=" + encodeURIComponent(clean) : "/builder"); };
  return (
    <section className="relative pt-28 pb-16 sm:pt-36 sm:pb-24 overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-500/15 via-blue-600/5 to-transparent" />
      <div className="container mx-auto px-4 sm:px-6 text-center max-w-4xl">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-xs sm:text-sm font-semibold text-cyan-200 mb-6"><Sparkles className="w-4 h-4" />Not Just a WebView • True Native Architecture</div>
        <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-foreground leading-[1.15] mb-6"><span className="block">Not Just a WebView,</span><span className="block mt-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 bg-clip-text text-transparent">Build a True Native Mobile App</span></h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-8 leading-relaxed">Unlike basic wrapper tools, APPFISM powers your website, HTML/ZIP bundle, or no-code template with native bottom navigation, push notifications, offline mode, and store-ready Android & iOS cloud builds.</p>
        <form onSubmit={handleStart} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-xl mx-auto mb-4 p-2 rounded-2xl bg-card/80 border border-border/80 shadow-xl backdrop-blur-md">
          <div className="relative flex-1 flex items-center"><Smartphone className="w-4 h-4 text-muted-foreground ml-3 shrink-0" /><Input type="text" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} placeholder="https://yourwebsite.com" className="border-0 bg-transparent focus-visible:ring-0 text-sm sm:text-base" /></div>
          <Button type="submit" variant="hero" size="lg" className="gap-2 shrink-0">Build Native App<ArrowRight className="w-4 h-4" /></Button>
        </form>
        <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
          <Button type="button" variant="outline" size="sm" onClick={() => navigate("/builder?mode=zip")} className="gap-2 border-purple-400/50 hover:bg-purple-500/10"><FileArchive className="w-4 h-4 text-purple-400" />Upload HTML / ZIP Bundle</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => navigate("/builder?mode=template")} className="gap-2 border-emerald-400/50 hover:bg-emerald-500/10"><LayoutTemplate className="w-4 h-4 text-emerald-400" />No Website? Use a Template</Button>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-7 text-xs sm:text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-cyan-400" />Native Bottom Navigation</span>
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-blue-400" />Push Notifications & Offline Mode</span>
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-purple-400" />Store-Ready APK, AAB & IPA</span>
        </div>
      </div>
    </section>
  );
};
export default HeroSection;