import { createContext, useContext, useEffect, useState } from 'react';
import { defaults, readPreferences, updatePreference, writePreferences } from './accessibilityPreferences.js';

const context = createContext(null);

export function AccessibilityProvider({ children }) {
  const [preferences, setPreferences] = useState(() => readPreferences(globalThis.localStorage));
  useEffect(() => {
    const root = document.documentElement;
    const { textSize, ...settings } = preferences;
    Object.assign(root.dataset, settings, { largeText: textSize >= 125 });
    root.style.setProperty('--text-scale', `${textSize}%`);
    writePreferences(globalThis.localStorage, preferences);
  }, [preferences]);

  function setPreference(key, value) {
    setPreferences(current => updatePreference(current, key, value));
  }

  return (
    <context.Provider value={{ preferences, setPreference, reset: () => setPreferences({ ...defaults }) }}>
      {children}
    </context.Provider>
  );
}

export function useAccessibility() {
  return useContext(context);
}
