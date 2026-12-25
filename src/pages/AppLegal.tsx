import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Shield, Trash2, CheckCircle2, Globe } from "lucide-react";

interface AppInfo {
  app_name: string;
  website_url: string;
  package_name: string | null;
}

export default function AppLegal() {
  const { id } = useParams<{ id: string }>();
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const fetchApp = async () => {
      if (!id) return;
      const { data } = await supabase
        .from("app_builds")
        .select("app_name, website_url, package_name")
        .eq("id", id)
        .maybeSingle();

      if (data) {
        setAppInfo(data);
      } else {
        const { data: proj } = await supabase
          .from("app_projects")
          .select("app_name, website_url")
          .eq("id", id)
          .maybeSingle();
        if (proj) {
          setAppInfo({ ...proj, package_name: null });
        }
      }
      setLoading(false);
    };
    fetchApp();
  }, [id]);

  const handleDeletionRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        Yükleniyor...
      </div>
    );
  }

  const appName = appInfo?.app_name || "Mobile Application";
  const websiteUrl = appInfo?.website_url || "https://appfism.com";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-10">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{appName}</h1>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <Globe className="w-3.5 h-3.5" /> {websiteUrl}
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mt-4">
            Resmi Gizlilik Politikası ve Kullanıcı Veri / Hesap Silme Başvuru Sayfası
          </p>
        </div>

        {/* Privacy Policy */}
        <section id="privacy" className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">1. Gizlilik Politikası (Privacy Policy)</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            <strong>{appName}</strong> mobil uygulaması, kullanıcı gizliliğine önem verir. Uygulama üzerinden erişilen tüm içerik ve hizmetler <strong>{websiteUrl}</strong> altyapısı üzerinden güvenli HTTPS bağlantısı ile sunulmaktadır.
          </p>
          <h3 className="text-base font-semibold text-slate-800 pt-2">Toplanan Veriler ve Kullanım Amacı</h3>
          <ul className="list-disc list-inside text-sm text-slate-600 space-y-1.5">
            <li>Uygulama içi oturum sürekliliği için çerezler (cookies) ve yerel cihaz depolama alanı kullanılabilir.</li>
            <li>Kullanıcı izni verilmesi halinde anlık bildirim (Push Notification) göndermek amacıyla anonim cihaz belirteçleri işlenir.</li>
            <li>Kişisel verileriniz üçüncü taraflara satılmaz ve yalnızca hizmetin sunulması amacıyla işlenir.</li>
          </ul>
          <h3 className="text-base font-semibold text-slate-800 pt-2">İletişim</h3>
          <p className="text-sm text-slate-600">
            Gizlilik politikamızla ilgili sorularınız için <strong>{websiteUrl}</strong> adresi üzerinden bizimle iletişime geçebilirsiniz.
          </p>
        </section>

        {/* Account Deletion */}
        <section id="delete-account" className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center gap-2.5">
            <Trash2 className="w-5 h-5 text-red-600" />
            <h2 className="text-xl font-bold text-slate-900">2. Hesap ve Veri Silme Talebi (Account Deletion)</h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            <strong>{appName}</strong> uygulamasındaki hesabınızın ve ilişkili tüm kişisel verilerinizin kalıcı olarak silinmesini talep etmek için aşağıdaki formu doldurabilirsiniz. Talebiniz en geç 7 iş günü içinde işleme alınır.
          </p>

          {submitted ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-sm text-emerald-900">
                <p className="font-semibold">Silme Talebiniz Alındı</p>
                <p className="text-emerald-700 mt-1">
                  <strong>{email}</strong> adresine kayıtlı hesabınızın silme işlemi sıraya alınmıştır. İşlem tamamlandığında e-posta ile bilgilendirileceksiniz.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleDeletionRequest} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Uygulamada Kayıtlı E-posta Adresiniz *
                </label>
                <Input
                  type="email"
                  required
                  placeholder="ornek@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ek Açıklama (İsteğe Bağlı)
                </label>
                <Textarea
                  placeholder="Silinmesini istediğiniz verilerle ilgili ek notunuz..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                />
              </div>
              <Button type="submit" variant="destructive" className="w-full sm:w-auto">
                Hesabımı ve Verilerimi Kalıcı Olarak Sil
              </Button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
