import { useTranslation } from 'react-i18next';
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
      ['What comes next', 'Job seekers can apply, track progress and request accommodations. The WhatsApp preview can help you discover jobs.'],
    ],
    links: [['/jobs', 'Explore jobs'], ['/contact', 'Get support guidance']],
  },
  employers: {
    title: 'For employers',
    intro: 'Help candidates understand the role, the workplace and what support is available before they decide to apply.',
    sections: [
      ['Describe the work clearly', 'Separate required skills from preferences, and describe work arrangements and experience expectations in plain language.'],
      ['Share specific accessibility details', 'Confirm features you can verify, such as step-free access, flexible hours or assistive technology. Mark details you cannot verify as unknown.'],
      ['Get started', 'Once your provider profile is approved, submit drafts for listing review.'],
    ],
    links: [['/register?role=employer', 'Create an employer account'], ['/jobs', 'See example listings']],
  },
  ngos: {
    title: 'For NGOs',
    intro: 'Support job seekers in comparing opportunities and deciding which workplace questions to ask.',
    sections: [
      ['Explore roles together', 'Use skill, location and accessibility filters to find example listings that fit the needs and interests of the people you support.'],
      ['Respect individual choices', 'Let each person decide whether to share disability-related information and which roles they want to explore.'],
      ['Create an organization account', 'Use your dashboard to create jobs, track review, and manage published listings.'],
    ],
    links: [['/register?role=ngo', 'Create an NGO account'], ['/jobs', 'Find jobs']],
  },
  contact: {
    title: 'Support guidance',
    intro: 'Find help with accounts, job search and support options.',
    sections: [
      ['Accounts and sign-in', 'Check that you are using the same email address you registered with. If your session has expired, log in again. Password recovery is not available in this version.'],
      ['Job listings', 'Use the job details page to distinguish reported workplace features from information that is unknown. Listings labeled as fictional demos are examples.'],
      ['Contacting the project', 'This version does not publish a support email, phone number or contact form. If you are using it as part of a project review, share feedback with the person who provided access and omit passwords or sensitive personal information.'],
    ],
    links: [['/login', 'Go to login'], ['/privacy', 'Read privacy information']],
  },
  privacy: {
    title: 'Privacy information',
    intro: 'How InclusiveJobs handles account, recruitment and messaging information.',
    sections: [
      ['Account information', 'Registration stores a name, email, role and a password hash. Employers and NGOs also supply an organization name. Disability information is not required to register.'],
      ['Session information', 'A session cookie keeps you signed in. Logging out clears that cookie from your browser.'],
      ['Recruitment and consent', 'The job provider can see your submitted work profile and accommodations you share. An NGO can see your work profile only while your permission is active. You can revoke that permission.'],
      ['Speech and messaging', 'Optional speech recognition may use your browser provider. InclusiveJobs does not store microphone audio. The WhatsApp preview sends no external messages and application status stays behind website sign-in.'],
      ['Public information', 'Public job pages show job and organization information. They do not display candidate profiles, applications or accommodation requests.'],
    ],
    links: [['/contact', 'Support guidance']],
  },
};

export default function InformationPage({ page }) {
  const { t } = useTranslation();
  const { title, intro, sections, links } = pages[page];
  usePageTitle(t(title));
  return (
    <>
      <header className="page-intro"><div className="container"><h1>{t(title)}</h1><p>{t(intro)}</p></div></header>
      <div className="container section">
        <div className="prose-panel">
          {sections.map(([heading, description]) => <section key={heading}><h2>{t(heading)}</h2><p>{t(description)}</p></section>)}
          <div className="button-row">{links.map(([to, label], index) => (
            <Link className={`button ${index ? 'button-outline' : 'button-primary'}`} key={to} to={to}>{t(label)}<ArrowRight size={16} aria-hidden="true" /></Link>
          ))}</div>
        </div>
      </div>
    </>
  );
}
