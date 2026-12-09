import { CircleCheck, CircleDot, Clock3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { applicationStatuses } from '../../../../shared/recruitment.mjs';
import { Field } from './DashboardControls.jsx';

export function ApplicationStatus({ status }) {
  const { t } = useTranslation();
  const Icon = status === 'offer_accepted' ? CircleCheck : status === 'interview_scheduled' ? Clock3 : CircleDot;
  return <span className="badge recruitment-status"><Icon size={15} aria-hidden="true" />{t(applicationStatuses[status] ?? 'Not specified')}</span>;
}

const snapshotLabels = {
  full_name: 'Full name', city: 'City', education_level: 'Education', experience: 'Previous experience (optional)',
  skills: 'Skills', vocational_skills: 'Vocational skills', artistic_talents: 'Artistic talents',
};
const education = {
  none: 'No formal education required', school: 'School education', vocational: 'Vocational training', higher: 'Higher education', unspecified: 'Not specified',
};

export function CandidateSnapshot({ profile }) {
  const { t } = useTranslation();
  const rows = Object.entries(snapshotLabels).filter(([key]) =>
    Array.isArray(profile?.[key]) ? profile[key].length : profile?.[key]);
  return rows.length ? <dl className="detail-facts">{rows.map(([key,label]) => <div key={key}>
    <dt>{t(label)}</dt><dd dir="auto">{Array.isArray(profile[key]) ? profile[key].join(', ')
      : key === 'education_level' ? t(education[profile[key]] ?? 'Not specified') : profile[key]}</dd>
  </div>)}</dl> : <p>{t('No profile details were shared with this application.')}</p>;
}

export function TextArea({ label,name,max=1200,required=false,defaultValue='' }) {
  return <Field label={label}>{id => <textarea id={id} name={name} maxLength={max} rows={3} required={required} defaultValue={defaultValue} dir="auto" />}</Field>;
}

export function ConfirmCheck({ label, name = 'confirm' }) {
  const { t } = useTranslation();
  return <label className="check-field">
    <input name={name} type="checkbox" required />{t(label)}
  </label>;
}

export function SubmitButton({ action, label }) {
  const { t } = useTranslation();
  return <button className="button button-primary" type="submit" disabled={action.busy}>
    {t(action.busy ? 'Please wait…' : label)}
  </button>;
}

export const interviewTypes = { online:'Online interview', telephone:'Telephone interview', in_person:'In-person interview' };
export const reportReasons = { abuse:'Abuse', fraud:'Suspected fraud',privacy:'Privacy concern',other:'Other concern' };
export const formatDate = (value, locale, options = {}) => new Intl.DateTimeFormat(locale,
  { dateStyle:'medium', timeStyle:'short', ...options }).format(new Date(value));
