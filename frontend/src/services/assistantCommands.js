export { availableCommands, citySearch, commands, recognizeCommand } from '../../../shared/assistant-intents.mjs';

const dashboards = { seeker:'/seeker/dashboard', employer:'/employer/dashboard', ngo:'/ngo/dashboard', admin:'/admin/dashboard' };

export function commandPlan(command, { role, path }) {
  const dashboard = Object.hasOwn(dashboards, role) ? dashboards[role] : null;
  const job = path.match(/^\/jobs\/([1-9][0-9]{0,9})\/?$/u)?.[1];
  if (['resume','resumeSaved','resumeNext','resumeBack'].includes(command.intent)) {
    if (!role) return {error:'Sign in to use this command.'};
    if (role!=='seeker') return {error:'This command needs a job seeker account.'};
    const resume = '/seeker/resume-builder';
    if (command.intent==='resume' || command.intent==='resumeSaved') return {
      path:resume+(command.intent==='resumeSaved' ? '?mode=saved' : ''),
    };
    return path===resume ? {resumeStep:command.intent==='resumeNext' ? 1 : -1} : {error:'Open the résumé builder first.'};
  }
  if (command.intent === 'search') return { path:'/jobs?' + new URLSearchParams(command.params) };
  if (command.intent === 'home') return { path:'/' };
  if (['dashboard','notifications'].includes(command.intent)) return dashboard ?
    { path:dashboard + (command.intent === 'notifications' ? '?view=notifications' : '') } : { error:'Sign in to use this command.' };
  if (command.intent === 'read') return job ? { job } : { error:'Open a job details page first.' };
  if (!['apply','status','saved','applications','recommendations','explain'].includes(command.intent)) return { error:'Command not recognised. Try an example below.' };
  if (!dashboard) return { error:'Sign in to use this command.' };
  if (role !== 'seeker') return { error:'This command needs a job seeker account.' };
  if (command.intent === 'apply') return job ? { path:`/jobs/${job}/apply` } : { error:'Open a job details page first.' };
  if (command.intent === 'recommendations') return { path:dashboard + '?view=recommendations' };
  if (command.intent === 'explain') return job ? { explanation:'/seeker/recommendations/' + job + '/explanation' }
    : { error:'Open a job details page first.' };
  if (command.intent === 'status') return { resource:'/seeker/applications' };
  return { path:dashboard + (command.intent === 'saved' ? '?view=saved' : '?view=applications') };
}
