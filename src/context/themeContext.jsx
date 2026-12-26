import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const THEME_MODE_KEY = "themeMode";
const VIEW_TYPE_KEY = "viewType";
const FONT_SIZE_KEY = "fontSize";
const SHOW_DARK_SWITCH_KEY = "showDarkSwitch";
const SHOW_SLIDER_KEY = "showSlider";

// Old web keys, read once to migrate saved preferences.
const LEGACY_DARK_MODE_KEY = "@darkmode";
const LEGACY_DARK_TOGGLE_KEY = "@darkmodetoggle";
const LEGACY_FONT_SIZE_KEY = "@fontSize";

const getSystemScheme = () => {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

export const ThemeContext = React.createContext({
  darkmode: false,
  toggleDarkMode: () => {},
  darkSwitch: true,
  toggleDarkSwitch: () => {},
  viewType: "card",
  toggleViewType: () => {},
  font: 24,
  updateFont: () => {},
  showAlert: () => {},
  theme: { isDark: false, mode: "light" },
  themeMode: "light",
  toggleTheme: () => {},
  setThemePreference: () => {},
  showSlider: true,
  toggleSlider: () => {},
});

export const ThemeProvider = ({ children }) => {
  const [themeMode, setThemeMode] = useState(getSystemScheme);
  const [systemScheme, setSystemScheme] = useState(getSystemScheme);
  const [viewType, setViewType] = useState("card");
  const [font, setFont] = useState(24);
  const [showDarkSwitch, setShowDarkSwitch] = useState(true);
  const [showSlider, setShowSlider] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved preferences, migrating the old web keys.
  useEffect(() => {
    try {
      let savedMode = localStorage.getItem(THEME_MODE_KEY);
      if (savedMode === null) {
        const legacyMode = localStorage.getItem(LEGACY_DARK_MODE_KEY);
        if (legacyMode !== null) {
          savedMode = legacyMode === "true" ? "dark" : "light";
        }
      }
      if (savedMode) {
        localStorage.setItem(THEME_MODE_KEY, savedMode);
        setThemeMode(savedMode);
      }

      const savedView = localStorage.getItem(VIEW_TYPE_KEY);
      if (savedView) setViewType(savedView);

      let savedFont = localStorage.getItem(FONT_SIZE_KEY);
      if (savedFont === null) {
        const legacyFont = localStorage.getItem(LEGACY_FONT_SIZE_KEY);
        if (legacyFont !== null) {
          savedFont = legacyFont;
          localStorage.setItem(FONT_SIZE_KEY, savedFont);
        }
      }
      if (savedFont) setFont(parseInt(savedFont, 10));

      let savedSwitch = localStorage.getItem(SHOW_DARK_SWITCH_KEY);
      if (savedSwitch === null) {
        const legacySwitch = localStorage.getItem(LEGACY_DARK_TOGGLE_KEY);
        if (legacySwitch !== null) {
          savedSwitch = legacySwitch === "true" ? "true" : "false";
          localStorage.setItem(SHOW_DARK_SWITCH_KEY, savedSwitch);
        }
      }
      if (savedSwitch !== null) setShowDarkSwitch(savedSwitch === "true");

      const savedSlider = localStorage.getItem(SHOW_SLIDER_KEY);
      if (savedSlider !== null) setShowSlider(savedSlider === "true");

      localStorage.removeItem(LEGACY_DARK_MODE_KEY);
      localStorage.removeItem(LEGACY_DARK_TOGGLE_KEY);
      localStorage.removeItem(LEGACY_FONT_SIZE_KEY);
    } catch (error) {
      console.warn("Error loading theme settings:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Follow the system theme while themeMode is "system".
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event) => {
      setSystemScheme(event.matches ? "dark" : "light");
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const effectiveMode = themeMode === "system" ? systemScheme : themeMode;
  const darkmode = effectiveMode === "dark";

  const showToast = (message) => {
    toast.dismiss();
    return toast(message);
  };

  const setThemePreference = (mode) => {
    setThemeMode(mode);
    localStorage.setItem(THEME_MODE_KEY, mode);
  };

  const value = useMemo(
    () => ({
      darkmode,
      toggleDarkMode: () => {
        const nextMode = darkmode ? "light" : "dark";
        setThemePreference(nextMode);
        showToast(!darkmode ? "Dark Mode Enabled" : "Light Mode Enabled");
      },
      theme: { isDark: darkmode, mode: effectiveMode },
      themeMode,
      toggleTheme: () => {
        const nextMode = darkmode ? "light" : "dark";
        setThemePreference(nextMode);
        showToast(!darkmode ? "Dark Mode Enabled" : "Light Mode Enabled");
      },
      setThemePreference,
      darkSwitch: showDarkSwitch,
      toggleDarkSwitch: () => {
        const next = !showDarkSwitch;
        setShowDarkSwitch(next);
        localStorage.setItem(SHOW_DARK_SWITCH_KEY, next.toString());
        showToast(
          next
            ? "Toggle in Every Page Enabled"
            : "Toggle in Every Page Disabled",
        );
      },
      viewType,
      toggleViewType: () => {
        const next = viewType === "card" ? "list" : "card";
        setViewType(next);
        localStorage.setItem(VIEW_TYPE_KEY, next);
      },
      font,
      previewFont: setFont,
      updateFont: (size) => {
        localStorage.setItem(FONT_SIZE_KEY, size.toString());
        setFont(size);
      },
      showSlider,
      toggleSlider: () => {
        const next = !showSlider;
        setShowSlider(next);
        localStorage.setItem(SHOW_SLIDER_KEY, next.toString());
      },
      showAlert: (message) => {
        showToast(message);
      },
    }),
    [darkmode, effectiveMode, themeMode, showDarkSwitch, viewType, font, showSlider],
  );

  if (!isLoaded) return null;

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};
