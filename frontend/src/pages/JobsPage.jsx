import { useTranslation } from 'react-i18next';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useId } from 'react';
import { useSearchParams } from 'react-router';
import JobCard from '../components/jobs/JobCard.jsx';
import Status from '../components/ui/Status.jsx';
import { useJobs } from '../hooks/useJobs.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { citySearch } from '../services/assistantCommands.js';
import { confirmedFeatures, facilityName, employmentType, workMode } from '../utils/jobs.js';
import { availabilityLabels, categories, educationLevels } from '../../../shared/marketplace.mjs';

const normalize = value => value.trim().toLowerCase();
const unique = items => [...new Set(items.filter(Boolean))].sort((first, second) => first.localeCompare(second));

function FilterSelect({ label, value, onChange, options, optionLabel = value => value }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={event => onChange(event.target.value)}>
        <option value="">{t("All options")}</option>
        {options.map(option => <option key={option} value={option}>{optionLabel(option)}</option>)}
      </select>
    </div>
  );
}

export default function JobsPage() {
  const { t, i18n } = useTranslation();
  usePageTitle(t('Find jobs'));
  const [params, setParams] = useSearchParams();
  const { data, loading, error, retry } = useJobs();
  const jobs = data ?? [];
  const keyword = params.get('q') ?? '';
  const location = params.get('location') ?? '';
  const mode = params.get('mode') ?? '';
  const type = params.get('type') ?? '';
  const feature = params.get('feature') ?? '';
  const sort = params.get('sort') ?? 'newest';
  const category = params.get('category') ?? '';
  const education = params.get('education') ?? '';
  const experience = params.get('experience') ?? '';
  const availability = params.get('availability') ?? '';
  const training = params.get('training') ?? '';
  const modes = unique(jobs.map(job => job.work_mode));
  const types = unique(jobs.map(job => job.employment_type));
  const features = unique(jobs.flatMap(job => confirmedFeatures(job).map(item => item.name)));

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  const results = jobs.filter(job => {
    const categoryLabel = categories[job.category];
    const searches = [job.title, job.organization.name, categoryLabel, t(categoryLabel), job.custom_category, ...(job.required_skills ?? [])].join(' ').toLowerCase();
    return normalize(keyword).split(/\s+/).every(word => searches.includes(word))
      && (job.location + (job.location === 'Remote' ? ' ' + t('Remote') : '')).toLowerCase().includes(normalize(citySearch(location)))
      && (!mode || job.work_mode === mode)
      && (!training || job.training_available === (training === 'yes'))
      && (!type || job.employment_type === type)
      && (!category || job.category === category)
      && (!education || job.education_level === education)
      && (!experience || job.min_years_experience === Number(experience))
      && (!availability || job.availability === availability)
      && (!feature || confirmedFeatures(job).some(item => item.name === feature));
  });

  if (sort === 'title') results.sort((first, second) => first.title.localeCompare(second.title));
  if (sort === 'experience') results.sort((first, second) => first.min_years_experience - second.min_years_experience);

  return (
    <>
      <section className="page-intro">
        <div className="container"><h1>{t("Find jobs")}</h1><p>{t("Explore roles by skill, location and confirmed workplace accessibility.")}</p></div>
      </section>
      <div className="container section discovery-layout">
        <aside className="card filters" aria-labelledby="filter-heading">
          <div className="filters-heading"><SlidersHorizontal size={19} aria-hidden="true" /><h2 id="filter-heading">{t("Filters")}</h2></div>
          <label className="field">{t("Job title or skill")} <input type="search" value={keyword} onChange={event => update('q', event.target.value)} placeholder={t("e.g. tailoring or hospitality")} />
          </label>
          <label className="field">{t("Location")} <input type="search" value={location} onChange={event => update('location', event.target.value)} placeholder={t("City or remote")} />
          </label>
          {!!modes.length && <FilterSelect label={t("Work mode")} value={mode} onChange={value => update('mode', value)} options={modes} optionLabel={key => t(workMode(key))} />}
          {!!types.length && <FilterSelect label={t("Employment type")} value={type} onChange={value => update('type', value)} options={types} optionLabel={key => t(employmentType(key))} />}
          <FilterSelect label={t("Job category")} value={category} onChange={value => update('category', value)} options={Object.keys(categories)} optionLabel={key => t(categories[key])} />
          <FilterSelect label={t("Education")} value={education} onChange={value => update('education', value)} options={Object.keys(educationLevels)} optionLabel={key => t(educationLevels[key])} />
          <FilterSelect label={t("Experience")} value={experience} onChange={value => update('experience', value)}
            options={unique(jobs.map(job => String(job.min_years_experience)))} optionLabel={value => value === '0' ? t('No prior experience required') : t('Minimum years: {{value}}', { value })} />
          <FilterSelect label={t("Training provided")} value={training} onChange={value => update('training', value)} options={['yes', 'no']} optionLabel={value => t(value === 'yes' ? 'Yes' : 'No')} />
          <FilterSelect label={t("Availability")} value={availability} onChange={value => update('availability', value)} options={Object.keys(availabilityLabels)} optionLabel={key => t(availabilityLabels[key])} />
          {!!features.length && <FilterSelect label={t("Accessibility feature")} value={feature} onChange={value => update('feature', value)} options={features} optionLabel={value => facilityName(value, t)} />}
          <button className="button button-outline" type="button" onClick={() => setParams({}, { replace: true })}>
            <RotateCcw size={16} aria-hidden="true" />{t("Clear filters")} </button>
        </aside>
        <section className="results" aria-labelledby="results-heading">
          <div className="results-bar">
            <div><h2 id="results-heading"><Search size={21} aria-hidden="true" /> {t("Job results")}</h2>
              {data && <p className="muted" role="status">{t(results.length === 1 ? "{{count}} job found" : "{{count}} jobs found", { count: new Intl.NumberFormat(i18n.resolvedLanguage).format(results.length) })}</p>}</div>
            {data && <div className="sort-label"><label htmlFor="jobs-sort">{t("Sort by")}</label>
              <select id="jobs-sort" value={sort} onChange={event => update('sort', event.target.value === 'newest' ? '' : event.target.value)}>
                <option value="newest">{t("Newest first")}</option><option value="title">{t("Title A–Z")}</option>
                <option value="experience">{t("Least experience")}</option>
              </select>
            </div>}
          </div>
          {loading && <Status kind="loading" title={t("Loading jobs…")} />}
          {error && <Status kind="error" title={t("Jobs could not be loaded.")} onRetry={retry}>{t("Please try the job service again.")}</Status>}
          {data && !results.length && <Status title={t("No jobs match your search.")}>{t("Try a different keyword or clear your filters.")}</Status>}
          {!!results.length && <div className="job-grid result-grid">{results.map(job => <JobCard key={job.id} job={job} />)}</div>}
        </section>
      </div>
    </>
  );
}
