import { allowedFields, check, choice, text } from '../utils/dashboard-validation.js';
import { resumeTemplates, personalFields, resumeSkills, resumeExperience, resumeEducation, resumeExtras } from '../../../shared/resumes.mjs';
import { localeRegistry } from '../../../shared/locales.mjs';

function record(value, fields, limit = 1200) {
  const item = value ?? {};
  allowedFields(item,Object.keys(fields));
  return Object.fromEntries(Object.entries(item).map(([key,input])=>[
    key, text(input, Array.isArray(fields[key]) ? fields[key][1] : limit) ?? '',
  ]));
}

function entries(value, fields) {
  const items = value ?? [];
  check(Array.isArray(items) && items.length <= 12, 'Use up to twelve entries per résumé section.');
  return items.map(item=>record(item,fields)).filter(item=>Object.values(item).some(Boolean));
}

function requireHttps(value) {
  if (!value) return;
  let url;
  try { url = new URL(value); } catch { /* Validation below. */ }
  check(url?.protocol==='https:' && !url.username && !url.password, 'Enter a valid HTTPS link.');
}

export function validateResume(body, updating = false) {
  allowedFields(body, ['title','language','template','content',...(updating ? ['version'] : [])]);
  const inner = body.content;
  allowedFields(inner,['personal','summary','skills','experience','education','extra']);
  const personal = record(inner.personal,personalFields);
  if (personal.email) check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(personal.email),'Enter a valid email address.');
  const extra = record(inner.extra,{...resumeExtras,portfolio:['Portfolio link (HTTPS)',300]});
  requireHttps(personal.link);
  requireHttps(extra.portfolio);
  const content = {
    personal, summary:text(inner.summary,1600) ?? '', skills:record(inner.skills,resumeSkills),
    experience:entries(inner.experience,resumeExperience), education:entries(inner.education,resumeEducation), extra,
  };
  check(Buffer.byteLength(JSON.stringify(content))<=30000,'This résumé is too long to save.');
  if (updating) check(Number.isInteger(body.version) && body.version>0 && body.version<=2147483646);
  return { title:text(body.title,100,true), language:choice(body.language,Object.keys(localeRegistry)),
    template:choice(body.template,Object.keys(resumeTemplates)),content,version:body.version };
}

const projection = 'id, title, language, template, content, version, created_at, updated_at';

export function createResumes(db) {
  async function list(owner) {
    return (await db.query(`SELECT id, title, language, template, version, created_at, updated_at
      FROM inclusive_jobs.resume_drafts WHERE seeker_id=$1 ORDER BY updated_at DESC,id DESC`,[owner])).rows;
  }

  async function get(owner,id,run=db.query) {
    const {rows:[result]}=await run(`SELECT ${projection} FROM inclusive_jobs.resume_drafts
      WHERE seeker_id=$1 AND id=$2`,[owner,id]);
    check(result,'Résumé not found.',404);
    return result;
  }

  async function save(owner,id,body) {
    const {title,language,template,content,version}=validateResume(body,id!=null);
    return db.transaction(async run=>{
      if (id==null) {
        await run('SELECT user_id FROM inclusive_jobs.seeker_profiles WHERE user_id=$1 FOR UPDATE',[owner]);
        const {rows:[{count}]}=await run('SELECT count(*)::int AS count FROM inclusive_jobs.resume_drafts WHERE seeker_id=$1',[owner]);
        check(count<30,'You can save up to thirty résumés.',409);
        const {rows:[result]}=await run(`INSERT INTO inclusive_jobs.resume_drafts(seeker_id,title,language,template,content)
          VALUES ($1,$2,$3,$4,$5) RETURNING ${projection}`,[owner,title,language,template,content]);
        return result;
      }
      const {rows:[result]}=await run(`UPDATE inclusive_jobs.resume_drafts SET title=$3,language=$4,
        template=$5,content=$6,version=version+1,updated_at=now()
        WHERE seeker_id=$1 AND id=$2 AND version=$7 RETURNING ${projection}`,[owner,id,title,language,template,content,version]);
      if (!result) {
        await get(owner,id,run);
        check(false,'This résumé changed in another tab. Reopen it before saving.',409);
      }
      return result;
    });
  }

  async function remove(owner,id,body) {
    allowedFields(body,['confirm']);
    check(body.confirm===true,'Confirm that you want to delete this résumé.');
    const {rowCount}=await db.query('DELETE FROM inclusive_jobs.resume_drafts WHERE seeker_id=$1 AND id=$2',[owner,id]);
    check(rowCount,'Résumé not found.',404);
  }

  return { list,get,save,remove };
}
