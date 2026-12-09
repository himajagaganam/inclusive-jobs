import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { categories, educationLevels, payPeriods } from '../../../../shared/marketplace.mjs';
import { useDashboardAction } from '../../hooks/useDashboardData.js';
import { dashboardRequest } from '../../services/dashboard.js';
import { Choice, Field, FormMessage } from './DashboardControls.jsx';

const modes = { on_site: 'On-site', hybrid: 'Hybrid', remote: 'Remote' };
const employment = { full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship', temporary: 'Temporary', freelance: 'Freelance', apprenticeship: 'Apprenticeship' };
const yesNo = { yes: 'Yes', no: 'No' };
const booleanValue = value => value == null ? '' : value ? 'yes' : 'no';

function toLocalTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.valueOf() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function readJob(form, facilities) {
  const fields = Object.fromEntries(new FormData(form));
  const number = value => value === '' ? null : Number(value);
  const boolean = value => value === '' ? null : value === 'yes';
  for (const facility of facilities) delete fields[`facility-${facility.id}`];
  return {
    ...fields,
    min_years_experience: Number(fields.min_years_experience || 0),
    vacancies: number(fields.vacancies), salary_min: number(fields.salary_min), salary_max: number(fields.salary_max),
    training_available: boolean(fields.training_available), accommodation_available: boolean(fields.accommodation_available),
    application_deadline: fields.application_deadline ? new Date(fields.application_deadline).toISOString() : null,
    required_skills: fields.required_skills.split(/[,،]/u).map(skill => skill.trim()).filter(Boolean),
    accessibility_features: facilities.map(facility => ({
      id: facility.id, status: form.elements.namedItem(`facility-${facility.id}`).value,
    })),
  };
}

export default function JobEditor({ job, facilities, verified, onSaved }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const previewHeading = useRef(null);
  const [preview, setPreview] = useState(null);
  const [jobId, setJobId] = useState(job?.id ?? null);
  const [draftVersion, setDraftVersion] = useState(job?.updated_at);
  const action = useDashboardAction();
  const savedFeatures = Object.fromEntries((job?.accessibility_features ?? []).map(feature => [feature.id, feature.status]));

  function save(event) {
    event.preventDefault();
    const submitForReview = event.nativeEvent.submitter?.value === 'review';
    const payload = readJob(event.currentTarget, facilities);
    action.run(async () => {
      const { job: draft } = await dashboardRequest(jobId ? `/employer/jobs/${jobId}` : '/employer/jobs',
        { method: jobId ? 'PATCH' : 'POST', data: { ...payload, ...(draftVersion ? { draft_version: draftVersion } : {}) } });
      setJobId(draft.id);
      setDraftVersion(draft.updated_at);
      if (submitForReview) await dashboardRequest(`/employer/jobs/${draft.id}/publish`, { method: 'POST' });
      onSaved();
    });
  }

  function showPreview() {
    if (!ref.current.reportValidity()) return;
    setPreview(readJob(ref.current, facilities));
    requestAnimationFrame(() => previewHeading.current?.focus());
  }

  const input = (label, key, options = {}) => <Field key={key} label={label} hint={options.hint}>
    {(id, hintId) => <input id={id} aria-describedby={hintId} name={key} defaultValue={options.value ?? job?.[key] ?? ''}
      required={options.required} maxLength={options.max} type={options.type ?? 'text'} min={options.min} max={options.limit} />}
  </Field>;
  const area = (label, key, max, required = false) => <Field label={label}>
    {id => <textarea id={id} name={key} rows={3} maxLength={max} defaultValue={job?.[key] ?? ''} required={required} />}
  </Field>;

  return (
    <section className="card detail-card stage5-panel">
      <h2>{t(job ? 'Edit job' : 'Post a job')}</h2>
      <p>{t('Drafts are private. Editing a listing sends it back to draft and it must be approved again.')}</p>
      {!verified && <p>{t('Provider approval is required before you can submit a job for review.')}</p>}
      <form ref={ref} onSubmit={save} className="stage5-form" aria-busy={action.busy}>
        <fieldset><legend>{t('About the role')}</legend>
          <div className="stage5-grid">
            {input('Job title', 'title', { required: true, max: 120 })}
            <Choice label="Job category" name="category" entries={categories} value={job?.category ?? 'other'} />
            {input('Custom category (optional)', 'custom_category', { max: 100 })}
            <Choice label="Listing language" name="content_language" entries={{ en: 'English', te: 'Telugu', hi: 'Hindi' }} value={job?.content_language ?? 'en'} />
          </div>
          {area('Job description', 'description', 4000, true)}
          {area('Responsibilities', 'responsibilities', 2000)}
          {input('City or public location', 'location', { required: true, max: 100, hint: 'Do not include a home address or private contact details.' })}
        </fieldset>
        <fieldset><legend>{t('Requirements')}</legend>
          <div className="stage5-grid">
            <Choice label="Education" name="education_level" entries={educationLevels} value={job?.education_level ?? 'unspecified'} />
            {input('Years of experience (0 for none)', 'min_years_experience', { type: 'number', min: 0, limit: 80, value: job?.min_years_experience ?? 0 })}
            {input('Required skills, separated by commas', 'required_skills', { value: (job?.required_skills ?? []).join(', '), max: 1400 })}
            <Choice label="Training provided" name="training_available" entries={yesNo} value={booleanValue(job?.training_available)} optional />
          </div>
          {area('Qualifications', 'qualifications', 1200)}
        </fieldset>
        <fieldset><legend>{t('Employment details')}</legend>
          <div className="stage5-grid">
            <Choice label="Employment type" name="employment_type" entries={employment} value={job?.employment_type ?? 'full_time'} />
            <Choice label="Work mode" name="work_mode" entries={modes} value={job?.work_mode ?? 'on_site'} />
            {input('Working hours', 'work_schedule', { max: 180 })}
            {input('Vacancies', 'vacancies', { type: 'number', min: 0, limit: 10000 })}
            {input('Application deadline', 'application_deadline', { type: 'datetime-local', value: toLocalTime(job?.application_deadline) })}
            {input('Minimum salary', 'salary_min', { type: 'number', min: 0, limit: 1000000000 })}
            {input('Maximum salary', 'salary_max', { type: 'number', min: 0, limit: 1000000000 })}
            {input('Salary currency code', 'salary_currency', { value: job?.salary_currency ?? 'INR', max: 3 })}
            <Choice label="Salary frequency" name="salary_frequency" entries={payPeriods} value={job?.salary_frequency} optional />
          </div>
        </fieldset>
        <fieldset><legend>{t('Workplace accessibility')}</legend>
          <p>{t('Select only facilities you can confirm. Use Unknown if information is missing.')}</p>
          <div className="stage5-grid">
            {facilities.map(facility => <Choice key={facility.id} label={facility.name}
              name={`facility-${facility.id}`} entries={{ unknown: 'Unknown', confirmed: 'Available', unavailable: 'Unavailable' }}
              value={savedFeatures[facility.id] ?? 'unknown'} />)}
            <Choice label="Accommodation available" name="accommodation_available" entries={yesNo} value={booleanValue(job?.accommodation_available)} optional />
          </div>
        </fieldset>
        <FormMessage action={action} />
        <div className="button-row">
          <button type="submit" className="button button-primary" disabled={action.busy}>{t('Save as draft')}</button>
          <button type="button" className="button button-outline" onClick={showPreview}>{t('Preview job')}</button>
          <button type="submit" value="review" className="button button-outline" disabled={action.busy || !verified}>{t('Submit for review')}</button>
        </div>
      </form>
      {preview && <section className="stage5-preview" aria-labelledby="job-preview-title">
        <h3 tabIndex={-1} ref={previewHeading} id="job-preview-title">{t('Preview job')}</h3>
        <h4 dir="auto" lang={preview.content_language}>{preview.title}</h4>
        <p dir="auto" lang={preview.content_language}>{preview.description}</p>
        <p>{[preview.location, t(categories[preview.category]), t(employment[preview.employment_type]), t(modes[preview.work_mode])].join(' · ')}</p>
        {!!preview.required_skills.length && <p>{t('Skills')}: {preview.required_skills.join(', ')}</p>}
        {preview.vacancies != null && <p>{t('Vacancies: {{count}}', { count: preview.vacancies })}</p>}
        {preview.salary_min != null && <p>{t('Salary range')}: {preview.salary_currency} {preview.salary_min}–{preview.salary_max} {t(payPeriods[preview.salary_frequency] ?? 'Not specified')}</p>}
        <p>{t('Preview only. Your changes are not published.')}</p>
      </section>}
    </section>
  );
}
