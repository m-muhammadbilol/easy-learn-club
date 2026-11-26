'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { uz } from './uz';
import { en } from './en';

export type Locale = 'uz' | 'en';
export type Dictionary = typeof uz;

interface LanguageContextType {
  locale: Locale;
  t: Dictionary;
  setLocale: (locale: Locale) => void;
}

const dictionaries: Record<Locale, Dictionary> = {
  uz,
  en,
};

const LanguageContext = createContext<LanguageContextType>({
  locale: 'uz',
  t: uz,
  setLocale: () => {},
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>('uz');

  useEffect(() => {
    const saved = localStorage.getItem('elc_locale') as Locale;
    if (saved === 'uz' || saved === 'en') {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem('elc_locale', newLocale);
  };

  return (
    <LanguageContext.Provider value={{ locale, t: dictionaries[locale], setLocale }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

export { uz, en };
