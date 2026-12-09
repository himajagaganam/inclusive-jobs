import { createContext, useContext, useEffect, useState } from 'react';

const storageKey = 'inclusivejobs.accessibility.v1';
const context = createContext(null);

export const defaults = {
  theme: 'default', textSize: 100, lineHeight: 'normal', spacing: 'normal',
  font: 'system', links: false, reducedMotion: false, easyRead: false,
};

export const themes = {
  default: 'Default theme', dark: 'Dark theme', contrast: 'High contrast',
  soft: 'Soft reading', monochrome: 'Monochrome',
};

const options = {
  theme: Object.keys(themes), textSize: [100, 112, 125, 150],
  lineHeight: ['normal', 'relaxed', 'wide'], spacing: ['normal', 'relaxed', 'wide'],
  font: ['system', 'serif', 'mono'], links: [true, false], reducedMotion: [true, false], easyRead: [true, false],
};

function initialPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) =>
      [key, options[key].includes(saved?.[key]) ? saved[key] : fallback]));
  } catch {
    return defaults;
  }
}

export function AccessibilityProvider({ children }) {
  const [preferences, setPreferences] = useState(initialPreferences);
  useEffect(() => {
    const root = document.documentElement;
    const { theme, font, textSize, lineHeight, spacing, links, reducedMotion, easyRead } = preferences;
    Object.assign(root.dataset, {
      theme, font, lineHeight, spacing, links, reducedMotion, easyRead, largeText: textSize >= 125,
    });
    root.style.setProperty('--text-scale', `${textSize}%`);
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      // Preferences remain available for this session.
    }
  }, [preferences]);

  function setPreference(key, value) {
    if (options[key]?.includes(value)) setPreferences(current => ({ ...current, [key]: value }));
  }

  return (
    <context.Provider value={{ preferences, setPreference, reset: () => setPreferences(defaults) }}>
      {children}
    </context.Provider>
  );
}

export function useAccessibility() {
  return useContext(context);
}
