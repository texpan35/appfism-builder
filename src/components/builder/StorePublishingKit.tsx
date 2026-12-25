import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Copy, Check, ImageDown, ExternalLink, Store, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface StorePublishingKitProps {
  buildId: string | null;
  appName: string;
  websiteUrl: string;
  primaryColor: string;
  accentColor: string;
  customIcon?: string;
}

export default function StorePublishingKit({
  buildId,
  appName,
  websiteUrl,
  primaryColor,
  accentColor,
  customIcon,
}: StorePublishingKitProps) {
  const { toast } = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "https://appfism.com";
  const legalBaseUrl = buildId ? `${origin}/legal/${buildId}` : `${origin}/privacy`;
  const privacyUrl = `${legalBaseUrl}#privacy`;
  const deletionUrl = `${legalBaseUrl}#delete-account`;

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast({ title: "Kopyalandı", description: text });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const loadImage = (src?: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const downloadCanvas = (canvas: HTMLCanvasElement, filename: string) => {
    const link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const generateGraphic = async (type: "icon" | "feature" | "play_shot" | "ios_shot") => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const safeName = (appName || "App").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const iconImg = await loadImage(customIcon);

    if (type === "icon") {
      canvas.width = 512;
      canvas.height = 512;
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, primaryColor || "#3B82F6");
      grad.addColorStop(1, accentColor || "#8B5CF6");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      if (iconImg) {
        ctx.drawImage(iconImg, 64, 64, 384, 384);
      } else {
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 220px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText((appName || "A").charAt(0).toUpperCase(), 256, 268);
      }
      downloadCanvas(canvas, `${safeName}-play-icon-512x512.png`);
    } else if (type === "feature") {
      canvas.width = 1024;
      canvas.height = 500;
      const grad = ctx.createLinearGradient(0, 0, 1024, 500);
      grad.addColorStop(0, primaryColor || "#3B82F6");
      grad.addColorStop(1, accentColor || "#8B5CF6");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 500);

      if (iconImg) {
        ctx.drawImage(iconImg, 90, 130, 240, 240);
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 56px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(appName || "Mobile App", iconImg ? 370 : 100, 235);

      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "28px sans-serif";
      ctx.fillText(websiteUrl.replace(/^https?:\/\//, ""), iconImg ? 370 : 100, 295);

      downloadCanvas(canvas, `${safeName}-feature-graphic-1024x500.png`);
    } else {
      const isIos = type === "ios_shot";
      canvas.width = isIos ? 1179 : 1080;
      canvas.height = isIos ? 2556 : 1920;

      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, primaryColor || "#3B82F6");
      grad.addColorStop(1, accentColor || "#8B5CF6");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Title Header
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 72px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(appName || "Mobile App", canvas.width / 2, 220);

      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "36px sans-serif";
      ctx.fillText("Resmi Mobil Uygulama Deneyimi", canvas.width / 2, 295);

      // Phone Mockup Frame
      const frameW = canvas.width - 220;
      const frameH = canvas.height - 520;
      const frameX = 110;
      const frameY = 390;

      ctx.fillStyle = "#0F172A";
      ctx.beginPath();
      ctx.roundRect(frameX - 24, frameY - 24, frameW + 48, frameH + 48, 64);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(frameX, frameY, frameW, frameH, 44);
      ctx.fill();

      if (iconImg) {
        ctx.drawImage(iconImg, canvas.width / 2 - 120, frameY + frameH / 2 - 180, 240, 240);
      }
      ctx.fillStyle = "#0F172A";
      ctx.font = "bold 46px sans-serif";
      ctx.fillText(appName || "Mobile App", canvas.width / 2, frameY + frameH / 2 + 130);

      ctx.fillStyle = "#64748B";
      ctx.font = "30px sans-serif";
      ctx.fillText(websiteUrl, canvas.width / 2, frameY + frameH / 2 + 190);

      downloadCanvas(
        canvas,
        `${safeName}-${isIos ? "appstore-1179x2556" : "playstore-1080x1920"}.png`
      );
    }

    toast({ title: "Görsel İndirildi", description: "Mağaza görseli bilgisayarınıza kaydedildi." });
  };

  return (
    <div className="mt-6 glass-card rounded-2xl p-5 sm:p-6 border border-primary/20 text-left space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Store className="w-5 h-5" />
        </div>
        <div>
          <h4 className="font-display font-bold text-foreground text-base">
            Otomatik Mağaza Yayın Paketi (Google Play & App Store)
          </h4>
          <p className="text-xs text-muted-foreground">
            Mağaza başvurusu için zorunlu görselleri indirin ve otomatik üretilen yasal URL adreslerini kopyalayın.
          </p>
        </div>
      </div>

      {/* Store Graphics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <Button variant="outline" size="sm" className="justify-start text-xs h-9" onClick={() => generateGraphic("icon")}>
          <ImageDown className="w-3.5 h-3.5 mr-2 text-primary shrink-0" />
          512×512 İkon (Play)
        </Button>
        <Button variant="outline" size="sm" className="justify-start text-xs h-9" onClick={() => generateGraphic("feature")}>
          <ImageDown className="w-3.5 h-3.5 mr-2 text-primary shrink-0" />
          1024×500 Özellik Grafiği
        </Button>
        <Button variant="outline" size="sm" className="justify-start text-xs h-9" onClick={() => generateGraphic("play_shot")}>
          <ImageDown className="w-3.5 h-3.5 mr-2 text-primary shrink-0" />
          1080×1920 Play Ekran
        </Button>
        <Button variant="outline" size="sm" className="justify-start text-xs h-9" onClick={() => generateGraphic("ios_shot")}>
          <ImageDown className="w-3.5 h-3.5 mr-2 text-primary shrink-0" />
          1179×2556 iOS Ekran
        </Button>
      </div>

      {/* Legal URLs */}
      <div className="space-y-2.5 pt-2 border-t border-border/50">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          Otomatik Üretilen Mağaza Yasal Bağlantıları
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-secondary/40 text-xs">
          <div className="truncate">
            <span className="font-medium text-foreground mr-2">Gizlilik Politikası URL:</span>
            <span className="text-muted-foreground">{privacyUrl}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => copyText(privacyUrl, "privacy")}>
              {copiedKey === "privacy" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => window.open(privacyUrl, "_blank")}>
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-secondary/40 text-xs">
          <div className="truncate">
            <span className="font-medium text-foreground mr-2">Hesap Silme URL:</span>
            <span className="text-muted-foreground">{deletionUrl}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => copyText(deletionUrl, "delete")}>
              {copiedKey === "delete" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => window.open(deletionUrl, "_blank")}>
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
