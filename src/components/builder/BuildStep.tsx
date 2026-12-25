    // Use provided config (from rebuild) or current config
    const customBundleId =
      selectedPlatform === "ios"
        ? iosSigningConfig.bundleId
        : signingConfig.bundleId;

    const mappedNavItems =
      config.customNavItems && config.customNavItems.length > 0
        ? config.customNavItems.map((item) => ({
            label: item.label,
            icon: item.icon?.toLowerCase() || "home",
            url: config.websiteUrl,
          }))
        : (config.customTabLabels || []).map((label) => ({
            label,
            icon: "home",
            url: config.websiteUrl,
          }));

    const buildParams = buildConfig || {
      websiteUrl: config.websiteUrl,
      appName: config.appName || "My App",
      packageName: customBundleId,
      primaryColor: config.primaryColor,
      accentColor: config.accentColor,
      navigationStyle: config.navigationStyle,
      navItems: mappedNavItems,
      features: config.suggestedFeatures,
      appCategory: config.appCategory,
      description: config.description,
      iconStyle: config.iconStyle,
      customIcon: config.customIcon,
      splashScreenStyle: config.splashScreenStyle,
      customSplashScreen: config.customSplashScreen,
      storeReady,
      versionCode: config.versionCode || 1,
      versionName: config.versionName || "1.0",
    };


export default BuildStep;
