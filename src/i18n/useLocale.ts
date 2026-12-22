import { useEffect, useState } from "react";
import type { Locale } from "./types";

const LOCALE_STORAGE_KEY = "alz.locale.v1";

function isValidLocale(value: unknown): value is Locale {
  return value === "en" || value === "si" || value === "ta";
}

function readInitialLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidLocale(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
  return "en";
}

export function useLocale(): [Locale, (next: Locale) => void] {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage errors.
    }
  }, [locale]);

  return [locale, setLocaleState];
}
