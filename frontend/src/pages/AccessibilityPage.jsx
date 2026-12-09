import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import usePageTitle from '../hooks/usePageTitle.js';

export default function AccessibilityPage() {
  const { t } = useTranslation();
  const title = t('Accessibility help');
  usePageTitle(title);
  return <div className="container section"><article className="prose-panel">
    <h1>{title}</h1>
    <h2>{t('Reading and display preferences')}</h2>
    <p>{t('Open Accessibility in the header to change text size, letter spacing, word spacing, line height, colours, motion and reading preferences. Reset restores the defaults.')}</p>
    <h2>{t('Using the keyboard')}</h2>
    <p>{t('Use Tab and Shift+Tab to move between controls, Enter to follow links, and Escape to close dialogs. Skip to content moves directly to the main section.')}</p>
    <h2>{t('Using the assistant')}</h2>
    <p>{t('Type commands or use the microphone in English, Telugu or Hindi. Review the transcript before running it. Audio responses require a matching voice.')}</p>
    <p>{t('Job providers choose the language of their listings. Their original text is shown when a translation is unavailable.')}</p>
    <h2>{t('Requesting an accommodation')}</h2>
    <p>{t('Open an application in your job seeker dashboard and choose its accommodation section. Review what will be shared before confirming.')}</p>
    <h2>{t('Reporting an accessibility barrier')}</h2>
    <p>{t('Include the page address, what you tried and the browser or assistive technology you used. Leave out passwords and private application details.')}</p>
    <Link className="card-link" to="/contact">{t('Support guidance')}</Link>
  </article></div>;
}
