import { useState, useEffect, useRef } from "react";
import { Globe } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const SUPPORTED_LANGUAGES = [
  { code: "tr", label: "Türkçe", flag: "🇹🇷" },
  { code: "en", label: "English", flag: "🇺🇸" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "pt", label: "Português", flag: "🇵🇹" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
  { code: "ar", label: "العربية", flag: "🇸🇦" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "ko", label: "한국어", flag: "🇰🇷" },
  { code: "zh-CN", label: "中文", flag: "🇨🇳" },
  { code: "nl", label: "Nederlands", flag: "🇳🇱" },
  { code: "pl", label: "Polski", flag: "🇵🇱" },
  { code: "sv", label: "Svenska", flag: "🇸🇪" },
  { code: "hi", label: "हिन्दी", flag: "🇮🇳" },
  { code: "id", label: "Indonesia", flag: "🇮🇩" },
];

const ORIGINAL_TEXT_MAP = new WeakMap<Text, string>();
const CACHE_PREFIX = "appfism_tr_v6_";

function getLangCache(lang: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_PREFIX + lang) || "{}");
  } catch {
    return {};
  }
}

function saveLangCache(lang: string, cache: Record<string, string>) {
  try {
    localStorage.setItem(CACHE_PREFIX + lang, JSON.stringify(cache));
  } catch {}
}

async function fetchTranslations(texts: string[], targetLang: string): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const unique = Array.from(new Set(texts)).filter(
    (t) => t.length > 1 && !/^[\d\s.+%-]+$/.test(t)
  );
  if (unique.length === 0) return result;

  const host = ["translate", "googleapis", "com"].join(".");
  const path = ["translate_a", "single"].join("/");
  const base = "https://" + host + "/" + path;

  const chunkSize = 15;
  for (let i = 0; i < unique.length; i += chunkSize) {
    const chunk = unique.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map(async (text) => {
        try {
          const params = new URLSearchParams({
            client: "gtx",
            sl: "en",
            tl: targetLang,
            dt: "t",
            q: text,
          });
          const res = await fetch(base + "?" + params.toString());
          if (res.ok) {
            const data = await res.json();
            const translated = (data?.[0] || [])
              .map((part: any) => part?.[0] || "")
              .join("");
            if (translated) result[text] = translated.replace(/APPFİZM|Appfizm|appfizm/g, "APPFISM");
          }
        } catch {}
      })
    );
  }
  return result;
}

export const LanguageSwitcher = () => {
  const [lang, setLang] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("appfism_lang") || "tr";
    }
    return "tr";
  });
  const isTranslatingRef = useRef(false);

  const translatePage = async (targetLang: string) => {
    document.documentElement.dir = targetLang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = targetLang;

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (node) => node.parentElement?.closest("[translate=no], .notranslate, svg, script, style") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }); const nodes: Text[] = []; let current: Node | null;
    while ((current = walker.nextNode())) {
      const parentTag = current.parentElement?.tagName;
      if (parentTag === "SCRIPT" || parentTag === "STYLE" || parentTag === "NOSCRIPT") continue;
      const val = current.nodeValue;
      if (!val || !val.trim()) continue;
      if (!ORIGINAL_TEXT_MAP.has(current)) {
        ORIGINAL_TEXT_MAP.set(current, val);
      }
      nodes.push(current);
    }

    if (targetLang === "en") {
      nodes.forEach((n) => {
        const orig = ORIGINAL_TEXT_MAP.get(n);
        if (orig && n.nodeValue !== orig) n.nodeValue = orig;
      });
      return;
    }

    const cache = getLangCache(targetLang);
    const missing: string[] = [];

    nodes.forEach((n) => {
      const orig = ORIGINAL_TEXT_MAP.get(n)!;
      const trimmed = orig.trim();
      if (cache[trimmed]) {
        const nextVal = orig.replace(trimmed, cache[trimmed]);
        if (n.nodeValue !== nextVal) n.nodeValue = nextVal;
      } else {
        missing.push(trimmed);
      }
    });

    if (missing.length > 0 && !isTranslatingRef.current) {
      isTranslatingRef.current = true;
      try {
        const newlyTranslated = await fetchTranslations(missing, targetLang);
        const updatedCache = { ...getLangCache(targetLang), ...newlyTranslated };
        saveLangCache(targetLang, updatedCache);

        nodes.forEach((n) => {
          const orig = ORIGINAL_TEXT_MAP.get(n)!;
          const trimmed = orig.trim();
          if (updatedCache[trimmed]) {
            const nextVal = orig.replace(trimmed, updatedCache[trimmed]);
            if (n.nodeValue !== nextVal) n.nodeValue = nextVal;
          }
        });
      } finally {
        isTranslatingRef.current = false;
      }
    }
  };

  useEffect(() => {
    translatePage(lang);
    const timer = setTimeout(() => translatePage(lang), 700);
    const observer = new MutationObserver(() => {
      translatePage(lang);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [lang]);

  const handleLanguageChange = (newLang: string) => {
    setLang(newLang);
    localStorage.setItem("appfism_lang", newLang);
    translatePage(newLang);
  };

  return (
    <Select value={lang} onValueChange={handleLanguageChange}>
      <SelectTrigger className="w-[120px] h-9 text-xs bg-background/60 backdrop-blur-sm border-border/60">
        <div className="flex items-center gap-1.5 truncate">
          <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
          <SelectValue />
        </div>
      </SelectTrigger>
      <SelectContent>
        {SUPPORTED_LANGUAGES.map((item) => (
          <SelectItem key={item.code} value={item.code} className="text-xs">
            <span className="mr-1.5">{item.flag}</span>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
