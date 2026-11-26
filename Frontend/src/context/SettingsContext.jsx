import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AOS from 'aos';
import { translations } from '../i18n/translations';
import { safeGetItem, safeSetItem } from '../utils/storage';

const SettingsContext = createContext(undefined);
const KEY_LOCALE = 'karary_locale';
const KEY_THEME = 'karary_theme_mode';
const KEY_NOTIF = 'karary_notifications';

export const SettingsProvider = ({ children }) => {
  const [locale, setLocaleState] = useState(() => {
    const saved = safeGetItem(KEY_LOCALE);
    return saved === 'en' ? 'en' : 'ar';
  });
  const [themeMode, setThemeModeState] = useState(() => {
    const saved = safeGetItem(KEY_THEME);
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [notificationsEnabled, setNotificationsState] = useState(() => {
    return safeGetItem(KEY_NOTIF) !== 'false';
  });

  const isArabic = locale === 'ar';
  const direction = isArabic ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction;
    AOS.refresh();
  }, [locale, direction]);

  const setLocale = useCallback((loc) => {
    safeSetItem(KEY_LOCALE, loc);
    setLocaleState(loc);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next = prev === 'ar' ? 'en' : 'ar';
      safeSetItem(KEY_LOCALE, next);
      return next;
    });
  }, []);

  const setThemeMode = useCallback((mode) => {
    safeSetItem(KEY_THEME, mode);
    setThemeModeState(mode);
  }, []);

  const toggleThemeMode = useCallback(() => {
    setThemeModeState((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      safeSetItem(KEY_THEME, next);
      return next;
    });
  }, []);

  const setNotificationsEnabled = useCallback((v) => {
    safeSetItem(KEY_NOTIF, String(v));
    setNotificationsState(v);
  }, []);

  const value = useMemo(
    () => ({
      locale,
      isArabic,
      direction,
      t: translations[locale],
      themeMode,
      notificationsEnabled,
      setLocale,
      toggleLocale,
      setThemeMode,
      toggleThemeMode,
      setNotificationsEnabled,
    }),
    [
      locale,
      isArabic,
      direction,
      themeMode,
      notificationsEnabled,
      setLocale,
      toggleLocale,
      setThemeMode,
      toggleThemeMode,
      setNotificationsEnabled,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
