"use client";

import { useEffect } from "react";
import {
  isThemePreference,
  themePreferenceChangedEventName,
  themeStorageKey,
} from "@/components/dashboard/types";

export function ThemeSynchronizer() {
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(themeStorageKey);
      document.documentElement.dataset.theme = isThemePreference(savedTheme)
        ? savedTheme
        : "light";
      window.dispatchEvent(new Event(themePreferenceChangedEventName));
    } catch (storageError) {
      console.error("Could not read the saved theme preference.", storageError);
    }
  }, []);

  return null;
}
