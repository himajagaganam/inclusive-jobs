import { Accessibility, Globe2, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';
import { textSizes, themes } from '../../context/accessibilityPreferences.js';
import { languages, selectLanguage } from '../../i18n/index.js';

function PreferenceSelect({ label, value, onChange, choices }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>
    <select id={id} value={value} onChange={event => onChange(event.target.value)}>
      {Object.entries(choices).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </div>;
}

export default function AccessibilityTools() {
  const dialog = useRef(null);
  const opener = useRef(null);
  const [languageError, setLanguageError] = useState(false);
  const { t, i18n } = useTranslation();
  const { preferences, setPreference, reset } = useAccessibility();
  const translateChoices = choices => Object.fromEntries(Object.entries(choices).map(([key, label]) => [key, t(label)]));
  const spacing = translateChoices({ normal: 'Default', relaxed: 'More space', wide: 'Most space' });

  return (
    <div className="access-tools">
      <div className="language-picker">
        <Globe2 size={17} aria-hidden="true" />
        <label className="sr-only" htmlFor="site-language">{t('Language')}</label>
        <select id="site-language" value={i18n.resolvedLanguage} onChange={async event => {
          setLanguageError(false);
          setLanguageError(!(await selectLanguage(event.target.value)));
        }}>
          {Object.entries(languages).map(([code, label]) => <option key={code} value={code} lang={code}>{label}</option>)}
        </select>
      </div>
      {languageError && <p role="alert">{t('Could not load that language. Try again.')}</p>}
      <button ref={opener} className="button button-outline" type="button" onClick={() => dialog.current.showModal()} aria-haspopup="dialog">
        <Accessibility size={18} aria-hidden="true" />{t('Accessibility settings')}
      </button>
      <dialog ref={dialog} className="access-dialog" aria-labelledby="access-title" onClose={() => opener.current?.focus()}>
        <div className="access-dialog-heading">
          <h2 id="access-title">{t('Accessibility settings')}</h2>
          <button className="button button-outline" type="button" onClick={() => dialog.current.close()}>
            <X size={19} aria-hidden="true" /><span className="sr-only">{t('Close')}</span>
          </button>
        </div>
        <div className="access-options">
          <PreferenceSelect label={t('Theme')} choices={translateChoices(themes)} value={preferences.theme} onChange={value => setPreference('theme', value)} />
          <PreferenceSelect label={t('Text size')} choices={Object.fromEntries(textSizes.map(size => [size, new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(size / 100)]))} value={preferences.textSize} onChange={value => setPreference('textSize', Number(value))} />
          <PreferenceSelect label={t('Line height')} choices={spacing} value={preferences.lineHeight} onChange={value => setPreference('lineHeight', value)} />
          <PreferenceSelect label={t('Letter spacing')} choices={spacing} value={preferences.letterSpacing} onChange={value => setPreference('letterSpacing', value)} />
          <PreferenceSelect label={t('Word spacing')} choices={spacing} value={preferences.wordSpacing} onChange={value => setPreference('wordSpacing', value)} />
          <PreferenceSelect label={t('Reading font')} choices={translateChoices({ system: 'System font', serif: 'Serif', mono: 'Monospace' })} value={preferences.font} onChange={value => setPreference('font', value)} />
          {Object.entries({ links: 'Highlight links', reducedMotion: 'Reduce motion', easyRead: 'Easy-read summaries' }).map(([key, label]) =>
            <label className="check-field" key={key}><input type="checkbox" checked={preferences[key]} onChange={event => setPreference(key, event.target.checked)} />{t(label)}</label>)}
        </div>
        <button className="button button-outline" type="button" onClick={reset}>{t('Reset preferences')}</button>
      </dialog>
    </div>
  );
}
