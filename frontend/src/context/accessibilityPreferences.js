export const accessibilityStorageKey = 'inclusivejobs.accessibility.v1';
export const textSizes = [100, 112, 125, 150, 175, 200];
export const spacingOptions = ['normal', 'relaxed', 'wide'];
export const themes = {
  default: 'Default theme', dark: 'Dark theme', contrast: 'High contrast',
  soft: 'Soft reading', monochrome: 'Monochrome',
};

export const defaults = {
  theme: 'default', textSize: 100, lineHeight: 'normal', letterSpacing: 'normal', wordSpacing: 'normal',
  font: 'system', links: false, reducedMotion: false, easyRead: false,
};

const options = {
  theme: Object.keys(themes), textSize: textSizes, lineHeight: spacingOptions,
  letterSpacing: spacingOptions, wordSpacing: spacingOptions,
  font: ['system','serif','mono'], links: [true,false], reducedMotion: [true,false], easyRead: [true,false],
};

export function updatePreference(current, key, value) {
  return options[key]?.includes(value) ? { ...current, [key]: value } : current;
}

export function readPreferences(storage) {
  try {
    const saved = JSON.parse(storage.getItem(accessibilityStorageKey));
    let result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const legacy = ['letterSpacing','wordSpacing'].includes(key) ? saved?.spacing : undefined;
      result = updatePreference(result, key, saved?.[key] ?? legacy);
    }
    return result;
  } catch { return { ...defaults }; }
}

export function writePreferences(storage, preferences) {
  try { storage.setItem(accessibilityStorageKey, JSON.stringify(preferences)); }
  catch { /* Settings still apply in this session. */ }
}

export function nextTextSize(size, direction) {
  return direction > 0 ? textSizes.find(value => value > size) ?? textSizes.at(-1)
    : textSizes.findLast(value => value < size) ?? textSizes[0];
}
