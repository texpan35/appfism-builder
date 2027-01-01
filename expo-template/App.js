import React, { useState, useRef, useEffect } from "react";
import {
  SafeAreaView,
  StatusBar,
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  BackHandler,
  ActivityIndicator,
  Linking,
  Platform,
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import config from "./runtime-config.json";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const INJECTED_VIEWPORT_FIX = `
  (function() {
    var meta = document.querySelector('meta[name="viewport"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'viewport';
      document.head.appendChild(meta);
    }
    meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
    var style = document.createElement('style');
    style.innerHTML = 'html, body { max-width: 100vw !important; overflow-x: hidden !important; box-sizing: border-box !important; } * { max-width: 100vw; box-sizing: border-box; }';
    document.head.appendChild(style);
  })();
  true;
`;

export default function App() {
  const webRef = useRef(null);
  const [selectedTab, setSelectedTab] = useState(0);
  const [currentUrl, setCurrentUrl] = useState(
    config.websiteUrl || "https://appfism.com"
  );
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);

  const showTabBar = config.navigationStyle !== "none";

  const navItems =
    Array.isArray(config.navItems) && config.navItems.length > 0
      ? config.navItems
      : [
          {
            label: "Ana Sayfa",
            icon: "home",
            url: config.websiteUrl || "https://appfism.com",
          },
          {
            label: "Kesfet",
            icon: "compass",
            url: config.websiteUrl || "https://appfism.com",
          },
          {
            label: "Iletisim",
            icon: "mail",
            url: config.websiteUrl || "https://appfism.com",
          },
        ];

  useEffect(() => {
    const registerPush = async () => {
      try {
        const { status: existingStatus } =
          await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus === "granted" && Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
          });
        }
      } catch (_) {}
    };
    registerPush();
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      if (canGoBack && webRef.current) {
        webRef.current.goBack();
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [canGoBack]);

  const primaryColor = config.primaryColor || "#0EA5E9";

  const getIconName = (icon) => {
    const k = String(icon || "").toLowerCase();
    if (k.includes("home")) return "home-outline";
    if (k.includes("compass")) return "compass-outline";
    if (k.includes("mail")) return "mail-outline";
    if (k.includes("settings")) return "settings-outline";
    return "apps-outline";
  };

  const handleShouldStartLoad = (request) => {
    const url = request?.url || "";
    if (
      url.startsWith("tel:") ||
      url.startsWith("mailto:") ||
      url.startsWith("whatsapp:") ||
      url.includes("wa.me/") ||
      url.includes("https://whatsapp.com")
    ) {
      Linking.openURL(url).catch(() => {});
      return false;
    }
    return true;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <View style={styles.webWrap}>
        {hasError ? (
          <View style={styles.offlineBox}>
            <Ionicons name="cloud-offline-outline" size={56} color={primaryColor} />
            <Text style={styles.offlineTitle}>Bağlantı Kurulamadı</Text>
            <Text style={styles.offlineDesc}>
              İnternet bağlantınızı kontrol edip tekrar deneyin.
            </Text>
            <TouchableOpacity
              style={[styles.retryBtn, { backgroundColor: primaryColor }]}
              onPress={() => {
                setHasError(false);
                setLoading(true);
                webRef.current?.reload();
              }}
            >
              <Text style={styles.retryText}>Tekrar Dene</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <WebView
            ref={webRef}
            source={{ uri: currentUrl }}
            injectedJavaScript={INJECTED_VIEWPORT_FIX}
            scalesPageToFit={false}
            bounces={false}
            showsHorizontalScrollIndicator={false}
            onLoadStart={() => {
              setLoading(true);
              setHasError(false);
            }}
            onLoadEnd={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setHasError(true);
            }}
            onNavigationStateChange={(navState) =>
              setCanGoBack(navState.canGoBack)
            }
            onShouldStartLoadWithRequest={handleShouldStartLoad}
            javaScriptEnabled
            domStorageEnabled
            allowsBackForwardNavigationGestures
            pullToRefreshEnabled
          />
        )}
        {loading && !hasError && (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={primaryColor} />
          </View>
        )}
      </View>
      {showTabBar && (
        <View style={styles.tabBar}>
          {navItems.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.tabItem}
              onPress={() => {
                setSelectedTab(idx);
                setHasError(false);
                if (item.url) setCurrentUrl(item.url);
              }}
            >
              <Ionicons
                name={getIconName(item.icon)}
                size={22}
                color={selectedTab === idx ? primaryColor : "#94A3B8"}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: selectedTab === idx ? primaryColor : "#94A3B8" },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  webWrap: { flex: 1, position: "relative" },
  loader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(15,23,42,0.4)",
  },
  offlineBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#0F172A",
  },
  offlineTitle: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "700",
    marginTop: 16,
  },
  offlineDesc: {
    color: "#94A3B8",
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryText: {
    color: "#0F172A",
    fontWeight: "700",
    fontSize: 15,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#0F172A",
    borderTopWidth: 1,
    borderTopColor: "#1E293B",
    paddingVertical: 8,
  },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  tabLabel: { fontSize: 11, marginTop: 3, fontWeight: "600" },
});
