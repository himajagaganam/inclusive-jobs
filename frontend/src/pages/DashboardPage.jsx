import { Link } from 'react-router';
import DashboardShell from '../components/dashboard/DashboardShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export const roleLabels = { seeker: 'Job seeker', employer: 'Employer', ngo: 'NGO', admin: 'Administrator' };

const roleContent = {
  seeker: ['Explore opportunities', 'Browse the public job listings and compare role requirements and workplace accessibility.', '/jobs', 'Find jobs', 'Applications and progress tracking will be available in a future release.'],
  employer: ['Prepare to hire inclusively', 'Review guidance on describing roles and reporting workplace accessibility.', '/employers', 'Read employer guidance', 'Publishing jobs and managing applications are planned.'],
  ngo: ['Support employment discovery', 'Find guidance for helping job seekers explore and compare opportunities.', '/ngos', 'Read NGO guidance', 'Referrals and placement tracking are planned.'],
  admin: ['Project information', 'Review the public information about InclusiveJobs and its approach.', '/about', 'About the project', 'Administration and moderation tools are planned.'],
};

export default function DashboardPage() {
  const { user } = useAuth();
  const title = `${roleLabels[user.role]} dashboard`;
  usePageTitle(title);
  const [heading, description, to, label, future] = roleContent[user.role];

  return (
    <DashboardShell user={user} title={title}>
      <div className="dashboard-content">
        <section className="card detail-card">
          <h2>Your account</h2>
          <dl className="detail-facts">
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Role</dt><dd>{roleLabels[user.role]}</dd></div>
            {user.organization && <>
              <div><dt>Organization</dt><dd>{user.organization.name}</dd></div>
              <div><dt>Verification</dt><dd className="capitalize">{user.organization.verificationStatus}</dd></div>
            </>}
          </dl>
        </section>
        <section className="card detail-card">
          <h2>{heading}</h2><p>{description}</p>
          <Link className="button button-primary" to={to}>{label}</Link>
        </section>
        <p className="dashboard-note">{future}</p>
      </div>
    </DashboardShell>
  );
}
