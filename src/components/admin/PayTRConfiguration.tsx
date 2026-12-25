import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CreditCard, Save, Copy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const PayTRConfiguration = () => {
  const [enabled, setEnabled] = useState(false);
  const [testMode, setTestMode] = useState(true);
  const [merchantId, setMerchantId] = useState("");
  const [merchantKey, setMerchantKey] = useState("");
  const [merchantSalt, setMerchantSalt] = useState("");
  const [saving, setSaving] = useState(false);

  const callbackUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/paytr-callback`;

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("payment_gateway_configs")
        .select("*")
        .eq("gateway", "paytr")
        .maybeSingle();

      if (data) {
        setEnabled(data.is_enabled ?? false);
        setTestMode(data.is_test_mode ?? true);
        const cfg = (data.is_test_mode ? data.sandbox_config : data.live_config) as any;
        if (cfg) {
          setMerchantId(cfg.merchant_id || "");
          setMerchantKey(cfg.merchant_key || "");
          setMerchantSalt(cfg.merchant_salt || "");
        }
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        merchant_id: merchantId.trim(),
        merchant_key: merchantKey.trim(),
        merchant_salt: merchantSalt.trim(),
      };

      const { data: existing } = await supabase
        .from("payment_gateway_configs")
        .select("id")
        .eq("gateway", "paytr")
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("payment_gateway_configs")
          .update({
            is_enabled: enabled,
            is_test_mode: testMode,
            sandbox_config: testMode ? payload : undefined,
            live_config: !testMode ? payload : undefined,
            updated_at: new Date().toISOString(),
          })
          .eq("gateway", "paytr");
        if (error) throw error;
      } else {
        const { error } = await supabase.from("payment_gateway_configs").insert({
          gateway: "paytr",
          is_enabled: enabled,
          is_test_mode: testMode,
          sandbox_config: payload,
          live_config: payload,
        });
        if (error) throw error;
      }
      toast.success("PayTR ayarları kaydedildi");
    } catch (err: any) {
      toast.error("Kaydedilemedi: " + (err.message || "Hata"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <CardTitle>PayTR Türkiye Ödeme Geçidi</CardTitle>
              <CardDescription>Türkiye müşterileri için TL kredi kartı ve taksitli ödeme altyapısı</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="paytr-test" className="text-xs">Test Modu</Label>
              <Switch id="paytr-test" checked={testMode} onCheckedChange={setTestMode} />
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="paytr-active" className="text-xs">Aktif</Label>
              <Switch id="paytr-active" checked={enabled} onCheckedChange={setEnabled} />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Mağaza No (Merchant ID)</Label>
            <Input value={merchantId} onChange={(e) => setMerchantId(e.target.value)} placeholder="123456" />
          </div>
          <div className="space-y-2">
            <Label>Mağaza Parolası (Merchant Key)</Label>
            <Input type="password" value={merchantKey} onChange={(e) => setMerchantKey(e.target.value)} placeholder="••••••••••••" />
          </div>
          <div className="space-y-2">
            <Label>Mağaza Gizli Anahtar (Merchant Salt)</Label>
            <Input type="password" value={merchantSalt} onChange={(e) => setMerchantSalt(e.target.value)} placeholder="••••••••••••" />
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <Label>PayTR Bildirim URL (Callback URL)</Label>
          <div className="flex gap-2">
            <Input value={callbackUrl} readOnly className="font-mono text-xs" />
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                navigator.clipboard.writeText(callbackUrl);
                toast.success("Callback URL kopyalandı");
              }}
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Bu adresi PayTR Mağaza Paneli → Ayarlar → Bildirim URL kısmına yapıştırın.
          </p>
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={handleSave} disabled={saving}>
            <Save className="w-4 h-4 mr-2" />
            {saving ? "Kaydediliyor..." : "PayTR Ayarlarını Kaydet"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

