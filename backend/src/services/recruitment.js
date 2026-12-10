import { query, transaction } from '../config/db.js';
import { allowedFields, check, choice, text } from '../utils/dashboard-validation.js';
import { accommodationTypes, providerTransitions } from '../../../shared/recruitment.mjs';
import { audit } from './dashboard-jobs.js';
import { accessApplication, candidateSnapshot, details, eligibleJob, finalStatuses, listApplications,
  liveApplicationJob, notification, recordStatus, snapshotVersion } from './recruitment-access.js';
import { createAssistanceService } from './recruitment-assistance.js';

function active(app) {
  check(!finalStatuses.includes(app.status), 'This application is no longer active.', 409);
}

async function cancelInterview(run, id) {
  const {rowCount}=await run("UPDATE inclusive_jobs.application_interviews SET status='cancelled',reschedule_message=NULL,updated_at=now() WHERE application_id=$1 AND status='scheduled' AND starts_at>now()", [id]);
  return rowCount>0;
}

export function createRecruitmentService(db = { query, transaction }) {
  const assistance = createAssistanceService(db);

  async function preview(seeker, jobId) {
    const job = await liveApplicationJob(db.query, jobId);
    const { rows: [previous] } = await db.query('SELECT id FROM inclusive_jobs.applications WHERE seeker_id=$1 AND job_id=$2', [seeker, jobId]);
    const profile = await candidateSnapshot(db.query, seeker);
    const { owner_user_id: _owner, ...publicJob } = job;
    return { job: publicJob, profile, version: snapshotVersion(profile), existing: previous?.id ?? null };
  }

  async function submit(seeker, jobId, body) {
    allowedFields(body, ['introduction','confirm','version','suggestion_id']);
    check(body.confirm === true, 'Confirm the information you want to share.');
    const introduction = text(body.introduction, 2000);
    return db.transaction(async run => {
      const job = await liveApplicationJob(run, jobId, true);
      const snapshot = await candidateSnapshot(run, seeker);
      check(body.version === snapshotVersion(snapshot), 'Your profile changed. Review it again before applying.', 409);
      let assistanceId = null;
      if (body.suggestion_id != null) assistanceId = await assistance.confirmSuggestion(run, seeker, jobId, body.suggestion_id);
      const { rows: [application] } = await run(`INSERT INTO inclusive_jobs.applications
        (job_id,seeker_id,introduction,candidate_snapshot,confirmed_at,assisted_consent_id)
        VALUES ($1,$2,$3,$4,now(),$5) ON CONFLICT (seeker_id,job_id) DO NOTHING RETURNING id`,
        [jobId, seeker, introduction, snapshot, assistanceId]);
      check(application, 'You already applied for this job.', 409);
      await recordStatus(run, seeker, application.id, 'submitted', 'application_submitted');
      await notification(run, seeker, 'application_submitted', { applicationId: application.id });
      await notification(run, job.owner_user_id, 'application_received', { applicationId: application.id });
      return { id: application.id, status: 'submitted' };
    });
  }

  async function providerStatus(actor, id, body) {
    allowedFields(body, ['status','offer_terms']);
    const status = choice(body.status, ['under_review','shortlisted','selected','offered','rejected']);
    const terms = status === 'offered' ? text(body.offer_terms, 2000, true) : null;
    return db.transaction(async run => {
      const application = await accessApplication(run, actor, id, true);
      check(providerTransitions[application.status]?.includes(status), 'That application status change is not allowed.', 409);
      if (status === 'offered') await liveApplicationJob(run, application.job_id, true);
      await run(`UPDATE inclusive_jobs.applications SET status=$2,
        offer_terms=COALESCE($3,offer_terms),updated_at=now() WHERE id=$1`, [id,status,terms]);
      if (status === 'rejected' && await cancelInterview(run,id)) {
        await notification(run,application.seeker_id,'interview_updated',{applicationId:id,change:'interview_cancelled'});
      }
      await recordStatus(run, actor.id, id, status);
      const event = { offered:'offer_received', selected:'application_selected', rejected:'application_rejected' }[status] ?? 'application_updated';
      await notification(run, application.seeker_id, event, { applicationId: id, status });
    });
  }

  async function withdraw(actor, id, body) {
    allowedFields(body, ['confirm','note']);
    check(body.confirm === true, 'Confirm that you want to withdraw.');
    const note = text(body.note, 500);
    return db.transaction(async run => {
      const application = await accessApplication(run, actor, id, true);
      active(application);
      await run("UPDATE inclusive_jobs.applications SET status='withdrawn', withdrawal_note=$2, withdrawn_at=now(), updated_at=now() WHERE id=$1", [id,note]);
      if (await cancelInterview(run,id)) {
        await notification(run,actor.id,'interview_updated',{applicationId:id,change:'interview_cancelled'});
      }
      await recordStatus(run, actor.id, id, 'withdrawn', 'application_withdrawn');
      await notification(run, application.provider_user_id, 'application_withdrawn', { applicationId: id });
    });
  }

  async function respondOffer(actor, id, body) {
    allowedFields(body, ['decision','confirm']);
    check(body.confirm === true, 'Confirm your offer response.');
    const accepted = choice(body.decision, ['accept','decline']) === 'accept';
    return db.transaction(async run => {
      const application = await accessApplication(run, actor, id, true);
      check(application.status === 'offered', 'There is no pending offer for this application.', 409);
      if (accepted) {
        await liveApplicationJob(run, application.job_id, true);
        const result = await run(`UPDATE inclusive_jobs.jobs j SET vacancies=j.vacancies-1,updated_at=now()
          FROM inclusive_jobs.organizations o JOIN inclusive_jobs.users owner ON owner.id=o.owner_user_id
          WHERE j.id=$1 AND j.organization_id=o.id AND ${eligibleJob}`, [application.job_id]);
        check(result.rowCount === 1, 'This job has no available vacancy for an offer.', 409);
      }
      const status = accepted ? 'offer_accepted' : 'offer_declined';
      await run('UPDATE inclusive_jobs.applications SET status=$2,offer_response_at=now(),updated_at=now() WHERE id=$1', [id,status]);
      await recordStatus(run, actor.id, id, status, 'offer_responded');
      await notification(run, application.provider_user_id, 'offer_responded', { applicationId:id,status });
      if (accepted) await notification(run, actor.id, 'offer_accepted', { applicationId:id });
    });
  }

  async function interview(actor, id, body, mode) {
    allowedFields(body, ['starts_at','time_zone','interview_type','instructions','meeting_url','arrangements','cancel']);
    check(body.cancel === undefined || typeof body.cancel === 'boolean');
    const cancel = body.cancel === true;
    let values;
    if (!cancel) {
      const zone = text(body.time_zone,80,true);
      try { new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { check(false, 'Enter a valid time zone.'); }
      const date = new Date(body.starts_at);
      check(typeof body.starts_at === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(body.starts_at)
        && Number.isFinite(date.valueOf()) && date > new Date(), 'Choose a future interview time.');
      const url = text(body.meeting_url,500);
      if (url) {
        let parsed;
        try { parsed = new URL(url); } catch { check(false, 'Enter a valid HTTPS meeting link.'); }
        check(parsed.protocol === 'https:' && !parsed.username && !parsed.password, 'Enter a valid HTTPS meeting link.');
      }
      const type = choice(body.interview_type, ['online','telephone','in_person']);
      check(!url || type === 'online', 'Meeting links are only for online interviews.');
      values = [date.toISOString(),zone,type,text(body.instructions,1200,true),url,text(body.arrangements,1200)];
    }
    return db.transaction(async run => {
      const application = await accessApplication(run, actor, id, true);
      check(['shortlisted','interview_scheduled'].includes(application.status), 'Shortlist the candidate before scheduling an interview.', 409);
      const { rows: [previous] } = await run('SELECT status FROM inclusive_jobs.application_interviews WHERE application_id=$1', [id]);
      check(mode === 'update' ? previous?.status === 'scheduled' : (!cancel && previous?.status !== 'scheduled'),
        'That interview change is not allowed.', 409);
      if (cancel) {
        await run("UPDATE inclusive_jobs.application_interviews SET status='cancelled',reschedule_message=NULL,updated_at=now() WHERE application_id=$1", [id]);
      } else {
        await run(`INSERT INTO inclusive_jobs.application_interviews (application_id,starts_at,time_zone,interview_type,instructions,meeting_url,arrangements)
          VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (application_id) DO UPDATE SET starts_at=excluded.starts_at,
          time_zone=excluded.time_zone,interview_type=excluded.interview_type,instructions=excluded.instructions,
          meeting_url=excluded.meeting_url,arrangements=excluded.arrangements,status='scheduled',
          reschedule_message=NULL,updated_at=now()`, [id,...values]);
      }
      const status = cancel ? 'shortlisted' : 'interview_scheduled';
      await run('UPDATE inclusive_jobs.applications SET status=$2,updated_at=now() WHERE id=$1', [id,status]);
      await recordStatus(run, actor.id, id, status, 'interview_updated');
      const change=cancel ? 'interview_cancelled' : mode==='update' ? 'interview_rescheduled' : 'interview_scheduled';
      await notification(run, application.seeker_id, 'interview_updated', { applicationId:id,change });
    });
  }

  async function reschedule(actor, id, body) {
    allowedFields(body, ['message']);
    const message = text(body.message,1000,true);
    return db.transaction(async run => {
      const app = await accessApplication(run, actor, id, true);
      check(app.status === 'interview_scheduled', 'There is no scheduled interview.', 409);
      const saved = await run("UPDATE inclusive_jobs.application_interviews SET reschedule_message=$2,updated_at=now() WHERE application_id=$1 AND status='scheduled'", [id,message]);
      check(saved.rowCount, 'There is no scheduled interview.', 409);
      await audit(run, actor.id, 'interview_reschedule_requested', 'application', id);
      await notification(run, app.provider_user_id, 'interview_reschedule', { applicationId:id });
    });
  }

  async function accommodate(actor, id, body) {
    allowedFields(body, ['category','details','share']);
    check(body.share === true, 'Confirm that you want to share this request.');
    const category = choice(body.category,Object.keys(accommodationTypes));
    const description = text(body.details,1200,category === 'other') ?? accommodationTypes[category];
    return db.transaction(async run => {
      const app = await accessApplication(run, actor, id, true);
      active(app);
      await run('INSERT INTO inclusive_jobs.accommodation_requests (application_id,requested_adjustment,category,shared_at) VALUES ($1,$2,$3,now())',
        [id,description,category]);
      await audit(run, actor.id, 'accommodation_requested', 'application', id);
      await notification(run, app.provider_user_id, 'accommodation_requested', { applicationId:id });
    });
  }

  async function accommodationStatus(actor, requestId, body) {
    allowedFields(body, ['status','note']);
    const seeker = actor.role === 'seeker';
    const status = choice(body.status,seeker ? ['withdrawn'] : ['acknowledged','accepted','alternative_proposed','declined']);
    const note = text(body.note,1200,status === 'alternative_proposed');
    return db.transaction(async run => {
      const owner = seeker ? 'a.seeker_id' : 'o.owner_user_id';
      const { rows: [entry] } = await run(`SELECT r.application_id FROM inclusive_jobs.accommodation_requests r
        JOIN inclusive_jobs.applications a ON a.id=r.application_id JOIN inclusive_jobs.jobs j ON j.id=a.job_id
        JOIN inclusive_jobs.organizations o ON o.id=j.organization_id WHERE r.id=$1 AND ${owner}=$2`, [requestId,actor.id]);
      check(entry, 'Accommodation request not found.', 404);
      const app = await accessApplication(run,actor,entry.application_id,true);
      const { rows: [request] } = await run('SELECT status,shared_at FROM inclusive_jobs.accommodation_requests WHERE id=$1 FOR UPDATE', [requestId]);
      check(seeker || request.shared_at, 'Accommodation request not found.', 404);
      check(request.status !== 'withdrawn' && request.status !== status && (seeker || !['accepted','declined','approved','fulfilled'].includes(request.status)),
        'That accommodation status change is not allowed.', 409);
      if (!seeker) active(app);
      if (seeker) await run("UPDATE inclusive_jobs.accommodation_requests SET status='withdrawn',updated_at=now() WHERE id=$1", [requestId]);
      else await run('UPDATE inclusive_jobs.accommodation_requests SET status=$2,response_note=$3,updated_at=now() WHERE id=$1', [requestId,status,note]);
      await audit(run, actor.id, 'accommodation_updated', 'application', app.id);
      if (!seeker) await notification(run, app.seeker_id, 'accommodation_updated', { applicationId:app.id });
    });
  }

  async function notifications(user) {
    const { rows } = await db.query(`SELECT id,message,event_type,event_params,read_at,created_at
      FROM inclusive_jobs.notifications WHERE user_id=$1 ORDER BY id DESC LIMIT 100`, [user]);
    const { rows: [count] } = await db.query('SELECT count(*)::int AS unread FROM inclusive_jobs.notifications WHERE user_id=$1 AND read_at IS NULL', [user]);
    return { notifications:rows, unread:count.unread };
  }

  async function markRead(user, id) {
    const result = await db.query(`UPDATE inclusive_jobs.notifications SET read_at=COALESCE(read_at,now())
      WHERE user_id=$1 AND ($2::int IS NULL OR id=$2)`, [user,id]);
    if (id) check(result.rowCount, 'Notification not found.', 404);
  }

  async function report(actor, id, body) {
    allowedFields(body, ['reason']);
    const reason = choice(body.reason,['abuse','fraud','privacy','other']);
    await db.transaction(async run => {
      await accessApplication(run,actor,id,true);
      const { rows: [report] } = await run(`INSERT INTO inclusive_jobs.recruitment_reports (application_id,reporter_user_id,reason)
        VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id`, [id,actor.id,reason]);
      check(report, 'You already reported this application.', 409);
      await audit(run,actor.id,'report_filed','report',report.id);
    });
  }

  async function reports() {
    const { rows } = await db.query('SELECT id, application_id, reason, status, created_at FROM inclusive_jobs.recruitment_reports ORDER BY id DESC LIMIT 100');
    return rows;
  }

  async function reviewReport(admin,id,body) {
    allowedFields(body,['status']);
    const state = choice(body.status,['resolved','dismissed']);
    await db.transaction(async run => {
      const result = await run("UPDATE inclusive_jobs.recruitment_reports SET status=$2,reviewed_at=now() WHERE id=$1 AND status='open'", [id,state]);
      check(result.rowCount, 'That report cannot be changed.', 409);
      await audit(run,admin,'report_reviewed','report',id);
    });
  }

  return { preview, submit, providerStatus, withdraw, respondOffer, interview, reschedule,
    accommodate, accommodationStatus, notifications, markRead, report, reports, reviewReport, assistance,
    list: (actor, jobId) => listApplications(db.query,actor,jobId), details: (actor,id) => details(db.query,actor,id) };
}
