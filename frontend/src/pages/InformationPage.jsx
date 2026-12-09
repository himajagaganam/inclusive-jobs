import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import usePageTitle from '../hooks/usePageTitle.js';

const pages = {
  about: {
    title: 'About InclusiveJobs',
    intro: 'InclusiveJobs is an employment discovery project for persons with disabilities, inclusive employers and NGOs.',
    sections: [
      ['What you can do now', 'Browse published listings, compare role requirements, and review the workplace accessibility information employers have provided. The current demonstration listings are fictional.'],
      ['Accessibility in practice', 'We use labeled controls, visible keyboard focus, responsive layouts and text descriptions for accessibility statuses. Workplace information can be confirmed, unavailable or unknown.'],
      ['What comes next', 'Candidate applications, progress tracking, accommodation workflows and opt-in WhatsApp recruitment are planned.'],
    ],
    links: [['/jobs', 'Explore jobs'], ['/contact', 'Get support guidance']],
  },
  employers: {
    title: 'For employers',
    intro: 'Help candidates understand the role, the workplace and what support is available before they decide to apply.',
    sections: [
      ['Describe the work clearly', 'Separate required skills from preferences, and describe work arrangements and experience expectations in plain language.'],
      ['Share specific accessibility details', 'Confirm features you can verify, such as step-free access, flexible hours or assistive technology. Mark details you cannot verify as unknown.'],
      ['Get started', 'You can create an employer account today. Organizations start unverified. Job publishing and recruitment tools are planned for a later stage.'],
    ],
    links: [['/register?role=employer', 'Create an employer account'], ['/jobs', 'See example listings']],
  },
  ngos: {
    title: 'For NGOs',
    intro: 'Support job seekers in comparing opportunities and deciding which workplace questions to ask.',
    sections: [
      ['Explore roles together', 'Use skill, location and accessibility filters to find example listings that fit the needs and interests of the people you support.'],
      ['Respect individual choices', 'Let each person decide whether to share disability-related information and which roles they want to explore.'],
      ['Create an organization account', 'NGO registration is available. Referral, placement tracking and shared recruitment workflows are future work.'],
    ],
    links: [['/register?role=ngo', 'Create an NGO account'], ['/jobs', 'Find jobs']],
  },
  contact: {
    title: 'Support guidance',
    intro: 'Find help navigating this development version of InclusiveJobs.',
    sections: [
      ['Accounts and sign-in', 'Check that you are using the same email address you registered with. If your session has expired, log in again. Password recovery is not available in this version.'],
      ['Job listings', 'Use the job details page to distinguish reported workplace features from information that is unknown. Listings labeled as fictional demos are examples.'],
      ['Contacting the project', 'This version does not publish a support email, phone number or contact form. If you are using it as part of a project review, share feedback with the person who provided access and omit passwords or sensitive personal information.'],
    ],
    links: [['/login', 'Go to login'], ['/privacy', 'Read privacy information']],
  },
  privacy: {
    title: 'Privacy information',
    intro: 'How the current development version of InclusiveJobs handles account and session information.',
    sections: [
      ['Account information', 'Registration stores a name, email, role and a password hash. Employers and NGOs also supply an organization name. Disability information is not required to register.'],
      ['Session information', 'A session cookie keeps you signed in. Logging out clears that cookie from your browser.'],
      ['Public information', 'Public job pages show job and organization information. They do not display candidate profiles, applications or accommodation requests.'],
    ],
    links: [['/contact', 'Support guidance']],
  },
};

export default function InformationPage({ page }) {
  const { title, intro, sections, links } = pages[page];
  usePageTitle(title);
  return (
    <>
      <header className="page-intro"><div className="container"><h1>{title}</h1><p>{intro}</p></div></header>
      <div className="container section">
        <div className="prose-panel">
          {sections.map(([heading, description]) => <section key={heading}><h2>{heading}</h2><p>{description}</p></section>)}
          <div className="button-row">{links.map(([to, label], index) => (
            <Link className={`button ${index ? 'button-outline' : 'button-primary'}`} key={to} to={to}>{label}<ArrowRight size={16} aria-hidden="true" /></Link>
          ))}</div>
        </div>
      </div>
    </>
  );
}
