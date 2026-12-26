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
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import config from "./runtime-config.json";

export default function App() {
  const webRef = useRef(null);
  const [selectedTab, setSelectedTab] = useState(0);
  const [currentUrl, setCurrentUrl] = useState(
    config.websiteUrl || "https://appfism.com"
  );
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);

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

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <View style={styles.webWrap}>
        <WebView
          ref={webRef}
          source={{ uri: currentUrl }}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onNavigationStateChange={(navState) =>
            setCanGoBack(navState.canGoBack)
          }
          javaScriptEnabled
          domStorageEnabled
          pullToRefreshEnabled
        />
        {loading && (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={primaryColor} />
          </View>
        )}
      </View>
      <View style={styles.tabBar}>
        {navItems.map((item, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.tabItem}
            onPress={() => {
              setSelectedTab(idx);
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
