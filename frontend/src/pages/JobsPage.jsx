import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useId } from 'react';
import { useSearchParams } from 'react-router';
import JobCard from '../components/jobs/JobCard.jsx';
import Status from '../components/ui/Status.jsx';
import { useJobs } from '../hooks/useJobs.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { confirmedFeatures, employmentType, workMode } from '../utils/jobs.js';

const normalize = value => value.trim().toLowerCase();
const unique = items => [...new Set(items.filter(Boolean))].sort((first, second) => first.localeCompare(second));

function FilterSelect({ label, value, onChange, options, optionLabel = value => value }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={event => onChange(event.target.value)}>
        <option value="">Any {label.toLowerCase()}</option>
        {options.map(option => <option key={option} value={option}>{optionLabel(option)}</option>)}
      </select>
    </div>
  );
}

export default function JobsPage() {
  usePageTitle('Find jobs');
  const [params, setParams] = useSearchParams();
  const { data, loading, error, retry } = useJobs();
  const jobs = data ?? [];
  const keyword = params.get('q') ?? '';
  const location = params.get('location') ?? '';
  const mode = params.get('mode') ?? '';
  const type = params.get('type') ?? '';
  const feature = params.get('feature') ?? '';
  const sort = params.get('sort') ?? 'newest';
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
    const searches = [job.title, job.organization.name, ...(job.required_skills ?? [])].join(' ').toLowerCase();
    return normalize(keyword).split(/\s+/).every(word => searches.includes(word))
      && job.location.toLowerCase().includes(normalize(location))
      && (!mode || job.work_mode === mode)
      && (!type || job.employment_type === type)
      && (!feature || confirmedFeatures(job).some(item => item.name === feature));
  });

  if (sort === 'title') results.sort((first, second) => first.title.localeCompare(second.title));
  if (sort === 'experience') results.sort((first, second) => first.min_years_experience - second.min_years_experience);

  return (
    <>
      <section className="page-intro">
        <div className="container"><h1>Find jobs</h1><p>Explore roles by skill, location and confirmed workplace accessibility.</p></div>
      </section>
      <div className="container section discovery-layout">
        <aside className="card filters" aria-labelledby="filter-heading">
          <div className="filters-heading"><SlidersHorizontal size={19} aria-hidden="true" /><h2 id="filter-heading">Filters</h2></div>
          <label className="field">Job title or skill
            <input type="search" value={keyword} onChange={event => update('q', event.target.value)} placeholder="e.g. design or SQL" />
          </label>
          <label className="field">Location
            <input type="search" value={location} onChange={event => update('location', event.target.value)} placeholder="City or remote" />
          </label>
          {!!modes.length && <FilterSelect label="Work mode" value={mode} onChange={value => update('mode', value)} options={modes} optionLabel={workMode} />}
          {!!types.length && <FilterSelect label="Employment type" value={type} onChange={value => update('type', value)} options={types} optionLabel={employmentType} />}
          {!!features.length && <FilterSelect label="Accessibility feature" value={feature} onChange={value => update('feature', value)} options={features} />}
          <button className="button button-outline" type="button" onClick={() => setParams({}, { replace: true })}>
            <RotateCcw size={16} aria-hidden="true" />Clear filters
          </button>
        </aside>
        <section className="results" aria-labelledby="results-heading">
          <div className="results-bar">
            <div><h2 id="results-heading"><Search size={21} aria-hidden="true" /> Job results</h2>
              {data && <p className="muted" role="status">{results.length} {results.length === 1 ? 'job' : 'jobs'} found</p>}</div>
            {data && <div className="sort-label"><label htmlFor="jobs-sort">Sort by</label>
              <select id="jobs-sort" value={sort} onChange={event => update('sort', event.target.value === 'newest' ? '' : event.target.value)}>
                <option value="newest">Newest first</option><option value="title">Title A–Z</option>
                <option value="experience">Least experience</option>
              </select>
            </div>}
          </div>
          {loading && <Status kind="loading" title="Loading jobs…" />}
          {error && <Status kind="error" title="Jobs could not be loaded." onRetry={retry}>Please try the job service again.</Status>}
          {data && !results.length && <Status title="No jobs match your search.">Try a different keyword or clear your filters.</Status>}
          {!!results.length && <div className="job-grid result-grid">{results.map(job => <JobCard key={job.id} job={job} />)}</div>}
        </section>
      </div>
    </>
  );
}
