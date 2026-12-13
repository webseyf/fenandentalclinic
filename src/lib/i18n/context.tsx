"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { Locale, LocalizedText } from "./types";
import { DICTIONARY, type SiteDictionary } from "./translations";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: SiteDictionary;
  pick: (text: LocalizedText) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)fenan_lang=(en|am|om)/);
    if (match && (match[1] === "en" || match[1] === "am" || match[1] === "om")) {
      const saved = match[1];
      document.documentElement.lang = saved;
      queueMicrotask(() => setLocaleState(saved));
    }
  }, []);

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    document.documentElement.lang = loc;
    document.cookie = `fenan_lang=${loc}; path=/; max-age=31536000; SameSite=Lax`;
  };

  const pick = (text: LocalizedText) => text[locale] || text.en;

  return (
    <LanguageContext.Provider
      value={{ locale, setLocale, t: DICTIONARY[locale], pick }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}

