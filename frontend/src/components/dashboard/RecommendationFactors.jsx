import { useTranslation } from 'react-i18next';
import { facilityName } from '../../utils/jobs.js';

export const factorLabels = {
  skills: 'Skills', interests: 'Skills and interests', location: 'Location', employment: 'Employment preferences',
  education: 'Education', experience: 'Experience', accessibility: 'Accessibility preferences',
};
export const factorStates = {
  match: 'Matches your preferences', partial: 'Partial match', conflict: 'Potential difference', unknown: 'Information unavailable',
};

export default function RecommendationFactors({ item }) {
  const { t, i18n } = useTranslation();
  const percent = value => new Intl.NumberFormat(i18n.resolvedLanguage, { style:'percent' }).format(value);
  const match = item.factors.filter(factor => ['match','partial'].includes(factor.state));
  const summary = match.map(factor => t(factorLabels[factor.key])).join(', ');
  return <>
    {item.score !== null && <p>{t('Compatibility: {{score}}', { score:percent(item.score / 100) })}</p>}
    {summary && <p>{t('Matching factors: {{factors}}', { factors:summary })}</p>}
    {item.job.education_level === 'none' && <p>{t('No formal education required')}</p>}
    {item.job.training_available && <p>{t('Training is available.')}</p>}
    {item.job.accessibility_features?.some(feature=>feature.status==='confirmed')
      ? <p>{t('Confirmed facilities: {{facilities}}', { facilities:item.job.accessibility_features.filter(feature=>feature.status==='confirmed')
        .map(feature=>facilityName(feature.name,t)).join(', ') })}</p>
      : <p>{t('No confirmed accessibility features listed')}</p>}
    {item.factors.length > 0 && <details>
      <summary>{t('Match breakdown')}</summary>
      <ul>{item.factors.map(factor => <li key={factor.key}>
        {t(factorLabels[factor.key])} · {t(factorStates[factor.state])} · {t('Weight: {{weight}}', { weight:percent(factor.weight / 100) })}
      </li>)}</ul>
      {item.facilityMatches.length > 0 && <ul>{item.facilityMatches.map(feature => <li key={feature.name}>
        {facilityName(feature.name,t)} · {t(({confirmed:'Available',unavailable:'Unavailable',unknown:'Unknown'})[feature.status])}
      </li>)}</ul>}
    </details>}
  </>;
}
