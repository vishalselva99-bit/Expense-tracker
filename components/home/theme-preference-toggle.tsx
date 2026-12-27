"use client";

import { Moon, Sun } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import {
  isThemePreference,
  themePreferenceChangedEventName,
  themeStorageKey,
  type ThemePreference,
} from "@/components/dashboard/types";

function subscribeToThemePreference(onChange: () => void) {
  window.addEventListener(themePreferenceChangedEventName, onChange);
  return () =>
    window.removeEventListener(themePreferenceChangedEventName, onChange);
}

function getThemeSnapshot(): ThemePreference {
  const currentTheme = document.documentElement.dataset.theme ?? null;
  return isThemePreference(currentTheme) ? currentTheme : "light";
}

function getServerThemeSnapshot(): ThemePreference {
  return "light";
}

export function ThemePreferenceToggle() {
  const theme = useSyncExternalStore(
    subscribeToThemePreference,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const [error, setError] = useState("");

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(themeStorageKey, nextTheme);
      document.documentElement.dataset.theme = nextTheme;
      window.dispatchEvent(new Event(themePreferenceChangedEventName));
      setError("");
    } catch (storageError) {
      console.error("Could not save the theme preference.", storageError);
      setError("Could not save your theme preference.");
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        aria-pressed={theme === "dark"}
        title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        onClick={toggleTheme}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#edf0ed] bg-white px-2.5 text-[11px] font-medium text-[#76817b] transition hover:border-[#c9dfd0] hover:text-[#47836a] sm:px-3"
      >
        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        <span className="hidden sm:inline">
          {theme === "dark" ? "Light theme" : "Dark theme"}
        </span>
      </button>
      {error && (
        <span
          role="alert"
          className="absolute right-0 top-full z-30 mt-2 w-56 rounded-lg border border-[#edf0ed] bg-white p-3 text-[11px] text-[#b85e54] shadow-lg"
        >
          {error}
        </span>
      )}
    </div>
  );
}
