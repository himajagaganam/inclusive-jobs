import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate, requireRoles, requireTrustedOrigin } from '../middleware/auth.js';
import { check } from '../utils/dashboard-validation.js';
import { providerRoles } from '../services/recruitment-access.js';

function numericId(value) {
  check(/^\d{1,10}$/.test(value) && Number(value) > 0 && Number(value) <= 2147483647, 'Invalid identifier.');
  return Number(value);
}

export function createRecruitmentRouter(auth, service) {
  const router = Router();
  const loggedIn = authenticate(auth);
  const seeker = ['seeker'];
  const admin = ['admin'];
  const participants = [...seeker,...providerRoles];
  const rate = rateLimit({ windowMs:60000, limit:30, standardHeaders:'draft-8', legacyHeaders:false,
    message:{ error:'Too many attempts. Please try again later.' } });
  function route(method, path, roles, work, status = 200, limited = false) {
    const mutation = method !== 'get';
    router[method](path, (_req,res,next)=>{ res.set('Cache-Control','no-store'); next(); }, loggedIn,
      ...(roles ? [requireRoles(...roles)] : []), ...(mutation ? [requireTrustedOrigin] : []),
      ...(limited ? [rate] : []), async (req,res)=>{
        const data = await work(req.user, req.params.id ? numericId(req.params.id) : null, req.body ?? {});
        if (status === 204) res.status(status).end();
        else res.status(status).json(data);
      });
  }

  route('get','/jobs/:id/application-preview',seeker,(user,id)=>service.preview(user.id,id));
  route('post','/jobs/:id/applications',seeker,(user,id,body)=>service.submit(user.id,id,body),201,true);
  route('get','/seeker/applications',seeker,user=>service.list(user));
  route('get','/seeker/applications/:id',seeker,(user,id)=>service.details(user,id));
  route('post','/seeker/applications/:id/withdraw',seeker,service.withdraw,204);
  route('post','/seeker/applications/:id/accommodations',seeker,service.accommodate,204,true);
  route('post','/seeker/applications/:id/offer-response',seeker,service.respondOffer,204);
  route('post','/seeker/applications/:id/reschedule',seeker,service.reschedule,204,true);
  route('patch','/seeker/accommodations/:id',seeker,service.accommodationStatus,204);
  route('get','/employer/applications',providerRoles,user=>service.list(user));
  route('get','/employer/jobs/:id/applications',providerRoles,(user,id)=>service.list(user,id));
  route('get','/employer/applications/:id',providerRoles,(user,id)=>service.details(user,id));
  route('patch','/employer/applications/:id/status',providerRoles,service.providerStatus,204);
  route('post','/employer/applications/:id/interview',providerRoles,(user,id,body)=>service.interview(user,id,body,'create'),204);
  route('patch','/employer/applications/:id/interview',providerRoles,(user,id,body)=>service.interview(user,id,body,'update'),204);
  route('patch','/employer/accommodations/:id',providerRoles,service.accommodationStatus,204);
  route('get','/notifications',null,user=>service.notifications(user.id));
  route('patch','/notifications/:id/read',null,(user,id)=>service.markRead(user.id,id),204);
  route('post','/notifications/read-all',null,user=>service.markRead(user.id,null),204);
  route('get','/seeker/assistance/ngos',seeker,async()=>({ organizations:await service.assistance.available() }));
  route('get','/seeker/assistance',seeker,user=>service.assistance.seekerList(user.id));
  route('post','/seeker/assistance',seeker,(user,_id,body)=>service.assistance.request(user.id,body),204,true);
  route('patch','/seeker/assistance/:id',seeker,(user,id,body)=>service.assistance.decide(user.id,id,body),204);
  route('get','/ngo/assistance',['ngo'],async user=>({ consents:await service.assistance.ngoList(user.id) }));
  route('get','/ngo/assistance/:id/profile',['ngo'],async(user,id)=>({ profile:await service.assistance.ngoProfile(user.id,id) }));
  route('post','/ngo/assistance/:id/suggestions',['ngo'],(user,id,body)=>service.assistance.suggest(user.id,id,body),204,true);
  route('post','/applications/:id/report',participants,service.report,204,true);
  route('get','/admin/recruitment-reports',admin,async()=>({ reports:await service.reports() }));
  route('patch','/admin/recruitment-reports/:id',admin,(user,id,body)=>service.reviewReport(user.id,id,body),204);
  return router;
}
