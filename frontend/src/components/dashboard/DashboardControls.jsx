import { useId } from 'react';
import { useTranslation } from 'react-i18next';

export const states = {
  draft: 'Draft', pending: 'Pending review', published: 'Published', paused: 'Paused', closed: 'Closed',
  rejected: 'Rejected', expired: 'Deadline passed', filled: 'Vacancies filled', unavailable: 'Unavailable', open: 'Open',
};

export function Field({ label, hint, children }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{t(label)}</label>
      {hint && <p className="muted" id={`${id}-hint`}>{t(hint)}</p>}
      {children(id, hint ? `${id}-hint` : undefined)}
    </div>
  );
}

export function Choice({ label, name, entries, value, optional = false, translateOptions = true, ...props }) {
  const { t } = useTranslation();
  return <Field label={label}>{id => (
    <select id={id} name={name} defaultValue={value ?? ''} {...props}>
      {optional && <option value="">{t('Not specified')}</option>}
      {Object.entries(entries).map(([key, text]) => <option value={key} key={key}>{translateOptions ? t(text) : text}</option>)}
    </select>
  )}</Field>;
}

export function FormMessage({ action }) {
  const { t, i18n } = useTranslation();
  const error = action.error && (i18n.exists(action.error) ? action.error : 'Unable to complete the request.');
  return <>
    {error && <p className="form-error" role="alert">{t(error)}</p>}
    {action.notice && <p className="form-success" role="status">{t(action.notice)}</p>}
  </>;
}

export function Counts({ data }) {
  const { t, i18n } = useTranslation();
  const formatter = new Intl.NumberFormat(i18n.resolvedLanguage);
  return <dl className="dashboard-counts">
    {data.map(([label, value]) => <div className="card" key={label}><dt>{t(label)}</dt><dd>{formatter.format(value)}</dd></div>)}
  </dl>;
}
