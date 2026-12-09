import { ArrowRight, BriefcaseBusiness, Compass, HandHeart, MessageCircle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import JobCard from '../components/jobs/JobCard.jsx';
import JobSearch from '../components/jobs/JobSearch.jsx';
import Status from '../components/ui/Status.jsx';
import { useJobs } from '../hooks/useJobs.js';
import usePageTitle from '../hooks/usePageTitle.js';

const journeys = [
  { title: 'Job seekers', description: 'Find roles that match your skills and learn what each workplace can offer.', link: 'Find jobs', to: '/jobs', Icon: Compass },
  { title: 'Employers', description: 'Learn how to make roles and workplace expectations clearer for candidates.', link: 'For employers', to: '/employers', Icon: BriefcaseBusiness },
  { title: 'NGOs', description: 'Help the people you support compare opportunities and prepare for their next step.', link: 'For NGOs', to: '/ngos', Icon: HandHeart },
];

const steps = [
  ['Create your profile', 'Get started with a job seeker account.'],
  ['Discover opportunities', 'Search jobs and review skills and workplace accessibility.'],
  ['Apply for jobs', 'Online applications are planned for a later release.'],
  ['Track your progress', 'Application updates will follow when applications are available.'],
];

export default function LandingPage() {
  usePageTitle('Talent Beyond Barriers');
  const { data, loading, error, retry } = useJobs();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-tag"><span /> Talent Beyond Barriers</p>
            <h1>Your talent.<br /><em>Your opportunity.</em></h1>
            <p>Discover meaningful employment with organizations that value your skills, individuality and potential.</p>
            <div className="button-row">
              <Link className="button button-light" to="/jobs">Explore Jobs <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="button button-hero-outline" to="/employers">Hire Inclusive Talent</Link>
            </div>
          </div>
          <div className="hero-media">
            <img src="/inclusive-workplace.webp" width="1200" height="800" fetchPriority="high"
              alt="Three coworkers discussing a project around a table, including a woman using a wheelchair" />
          </div>
        </div>
      </section>
      <div className="container search-container"><JobSearch /></div>

      <section className="container section featured" aria-labelledby="featured-heading">
        <div className="section-heading">
          <div><h2 id="featured-heading">Featured opportunities</h2><p>Explore roles, required skills and reported workplace accessibility.</p></div>
          <Link className="button button-outline" to="/jobs">Browse all jobs <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        {loading && <Status kind="loading" title="Loading featured jobs…" />}
        {error && <Status kind="error" title="Featured jobs are unavailable." onRetry={retry}>You can retry the job service.</Status>}
        {data?.length === 0 && <Status title="No published jobs yet." />}
        {!!data?.length && <div className="job-grid">{data.slice(0, 3).map(job => <JobCard key={job.id} job={job} />)}</div>}
      </section>

      <section className="journey-section">
        <div className="container section">
          <div className="section-heading"><div><h2>Paths for job seekers, employers and NGOs</h2><p>Find the information or next step that fits your role.</p></div></div>
          <div className="job-grid">
            {journeys.map(({ title, description, link, to, Icon }) => (
              <article className="card journey-card" key={to}>
                <span className="job-icon"><Icon size={21} aria-hidden="true" /></span>
                <h3>{title}</h3><p>{description}</p>
                <Link className="card-link" to={to}>{link} <ArrowRight size={16} aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container section" aria-labelledby="how-heading">
        <div className="section-heading"><div><h2 id="how-heading">How it works</h2></div></div>
        <ol className="steps">
          {steps.map(([title, description], index) => <li key={title}><span aria-hidden="true">{index + 1}</span><h3>{title}</h3><p>{description}</p></li>)}
        </ol>
      </section>
      <section className="container section inclusion-grid" aria-label="Accessibility and future updates">
        <article className="info-block">
          <ShieldCheck size={25} aria-hidden="true" />
          <h2>Accessibility and inclusion</h2>
          <p>Browse with a keyboard, use clearly labeled controls, and compare what employers report about their workplaces.</p>
          <Link className="card-link" to="/about">Read about our approach <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>
        <article className="info-block info-block-alt">
          <MessageCircle size={25} aria-hidden="true" />
          <h2>WhatsApp recruitment <span className="badge badge-demo">Coming soon</span></h2>
          <p>A future opt-in experience could help job seekers find roles and receive updates through chat. Recruitment through WhatsApp is currently unavailable.</p>
        </article>
      </section>
    </>
  );
}
