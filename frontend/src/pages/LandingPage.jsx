import { useTranslation } from 'react-i18next';
import { ArrowRight, BriefcaseBusiness, Compass, HandHeart, MessageCircle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import JobCard from '../components/jobs/JobCard.jsx';
import JobSearch from '../components/jobs/JobSearch.jsx';
import Status from '../components/ui/Status.jsx';
import { useJobs } from '../hooks/useJobs.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { categories } from '../../../shared/marketplace.mjs';
import { useAccessibility } from '../context/AccessibilityContext.jsx';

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
  const { t } = useTranslation();
  usePageTitle(t('Talent Beyond Barriers'));
  const { data, loading, error, retry } = useJobs();
  const { preferences } = useAccessibility();

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-tag"><span /> {t("Talent Beyond Barriers")}</p>
            <h1>{t("Your talent.")}<br /><em>{t("Your opportunity.")}</em></h1>
            <p>{preferences.easyRead ? t("Find work that matches your skills. You can see what support each workplace offers.") : t("Find work across trades, services, arts, education, technology and more. Explore roles for different skills and experience levels.")}</p>
            <div className="button-row">
              <Link className="button button-light" to="/jobs">{t("Explore Jobs")} <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="button button-hero-outline" to="/employers">{t("Hire Inclusive Talent")}</Link>
            </div>
          </div>
          <div className="hero-media">
            <img src="/textile-workshop.webp" width="1200" height="800" fetchPriority="high"
              alt={t("Two textile workers review a garment pattern beside a sewing machine.")} />
          </div>
        </div>
      </section>
      <div className="container search-container"><JobSearch /></div>

      <section className="container section" aria-labelledby="category-heading">
        <div className="section-heading"><div><h2 id="category-heading">{t("Browse job categories")}</h2><p>{t("Explore work across professions and training levels.")}</p></div></div>
        <div className="category-links">{Object.entries(categories).map(([key, label]) => (
          <Link key={key} className="button button-outline" to={`/jobs?category=${key}`}>{t(label)}</Link>
        ))}</div>
      </section>

      <section className="container section featured" aria-labelledby="featured-heading">
        <div className="section-heading">
          <div><h2 id="featured-heading">{t("Featured opportunities")}</h2><p>{t("Explore roles, required skills and reported workplace accessibility.")}</p></div>
          <Link className="button button-outline" to="/jobs">{t("Browse all jobs")} <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        {loading && <Status kind="loading" title={t("Loading featured jobs…")} />}
        {error && <Status kind="error" title={t("Featured jobs are unavailable.")} onRetry={retry}>{t("You can retry the job service.")}</Status>}
        {data?.length === 0 && <Status title={t("No published jobs yet.")} />}
        {!!data?.length && <div className="job-grid">{data.filter(job => job.availability === 'open').slice(0, 3).map(job => <JobCard key={job.id} job={job} />)}</div>}
      </section>

      <section className="journey-section">
        <div className="container section">
          <div className="section-heading"><div><h2>{t("Paths for job seekers, employers and NGOs")}</h2><p>{t("Find the information or next step that fits your role.")}</p></div></div>
          <div className="job-grid">
            {journeys.map(({ title, description, link, to, Icon }) => (
              <article className="card journey-card" key={to}>
                <span className="job-icon"><Icon size={21} aria-hidden="true" /></span>
                <h3>{t(title)}</h3><p>{t(description)}</p>
                <Link className="card-link" to={to}>{t(link)} <ArrowRight size={16} aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container section" aria-labelledby="how-heading">
        <div className="section-heading"><div><h2 id="how-heading">{t("How it works")}</h2></div></div>
        <ol className="steps">
          {steps.map(([title, description], index) => <li key={title}><span aria-hidden="true">{index + 1}</span><h3>{t(title)}</h3><p>{t(description)}</p></li>)}
        </ol>
      </section>
      <section className="container section inclusion-grid" aria-label={t("Accessibility and future updates")}>
        <article className="info-block">
          <ShieldCheck size={25} aria-hidden="true" />
          <h2>{t("Accessibility and inclusion")}</h2>
          <p>{t("Browse with a keyboard, use clearly labeled controls, and compare what employers report about their workplaces.")}</p>
          <Link className="card-link" to="/about">{t("Read about our approach")} <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>
        <article className="info-block info-block-alt">
          <MessageCircle size={25} aria-hidden="true" />
          <h2>{t("WhatsApp recruitment")} <span className="badge badge-demo">{t("Coming soon")}</span></h2>
          <p>{t("A future opt-in experience could help job seekers find roles and receive updates through chat. Recruitment through WhatsApp is currently unavailable.")}</p>
        </article>
      </section>
    </>
  );
}
