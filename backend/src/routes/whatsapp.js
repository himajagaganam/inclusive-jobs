import { Router, raw } from 'express';
import { rateLimit } from 'express-rate-limit';
import { query, transaction } from '../config/db.js';
import { check } from '../utils/dashboard-validation.js';
import { createCloudProcessor, createCloudTransport, parseMessages, parseReceipts, verifySignature, verifyToken, whatsappConfig } from '../services/whatsapp-cloud.js';
import { recordWhatsAppReceipt } from '../services/whatsapp-outbox.js';
import { createWhatsAppPreferences } from '../services/whatsapp-preferences.js';
import { authenticate, requireRoles, requireTrustedOrigin } from '../middleware/auth.js';
import { createConversation } from '../services/whatsapp-conversation.js';
import { createMessagingJobs } from '../services/whatsapp-search.js';

const limiter = limit => rateLimit({ windowMs:60000,limit,standardHeaders:'draft-8',legacyHeaders:false,
  message:{error:'Too many attempts. Please try again later.'} });

export function createWhatsAppWebhook({db={query,transaction}, config=whatsappConfig(), transport} = {}) {
  const router = Router();
  router.use((_request,response,next)=>{
    response.set('Cache-Control','no-store');
    if (!config.enabled) return response.status(config.requested ? 503 : 404).json({
      error:config.requested ? 'Messaging integration is not configured.' : 'Route not found',
    });
    next();
  });
  const converseInTransaction = (run, previous, text, options) =>
    createConversation(createMessagingJobs(run),config.base)(previous,text,options);
  const preferences=createWhatsAppPreferences(db,config);
  const processMessages = createCloudProcessor(db,config,converseInTransaction,transport ?? createCloudTransport(config),preferences.inbound);
  router.get('/',limiter(30),(request,response)=>{
    const { 'hub.mode':mode, 'hub.verify_token':token, 'hub.challenge':challenge } = request.query;
    if (mode!=='subscribe' || !verifyToken(token,config.verifyToken) || typeof challenge!=='string' || !/^\d{1,32}$/u.test(challenge))
      return response.sendStatus(403);
    response.type('text/plain').send(challenge);
  });
  router.post('/',limiter(180),raw({type:'application/json',limit:'256kb',inflate:false}),async (request,response)=>{
    if (!verifySignature(request.body,request.get('X-Hub-Signature-256'),config.appSecret)) return response.sendStatus(401);
    let payload;
    try { payload = JSON.parse(request.body.toString('utf8')); } catch { return response.sendStatus(400); }
    const messages = parseMessages(payload,config.phoneId);
    const receipts = config.notificationsEnabled ? parseReceipts(payload,config.phoneId) : [];
    if (messages.length>30 || receipts.length>250) return response.sendStatus(413);
    for (const receipt of receipts) await recordWhatsAppReceipt(db.query,receipt);
    const okay = await processMessages(messages);
    response.sendStatus(okay ? 200 : 502);
  });
  return router;
}

export function createWhatsAppSettings(auth,{db={query,transaction},config=whatsappConfig()}={}) {
  const router=Router();
  const settings=createWhatsAppPreferences(db,config);
  router.use((_request,response,next)=>{response.set('Cache-Control','no-store');next();});
  router.use(authenticate(auth),requireRoles('seeker'));
  router.get('/',async (request,response)=>response.json(await settings.settings(request.user.id)));
  router.post('/link',requireTrustedOrigin,rateLimit({
    windowMs:60000,limit:5,keyGenerator:request=>String(request.user.id),standardHeaders:'draft-8',legacyHeaders:false,
    message:{error:'Too many attempts. Please try again later.'},
  }),async (request,response)=>{
    response.json(await settings.link(request.user.id,request.body));
  });
  router.put('/',requireTrustedOrigin,async (request,response)=>{
    await settings.update(request.user.id,request.body);
    response.sendStatus(204);
  });
  router.delete('/',requireTrustedOrigin,async (request,response)=>{
    check(request.body?.confirm===true,'Confirm that you want to unlink this number.');
    await settings.unlink(request.user.id);
    response.sendStatus(204);
  });
  return router;
}

export function createWhatsAppPreview({db={query,transaction}, config=whatsappConfig()}={}) {
  const router = Router();
  const converse = createConversation(createMessagingJobs(db.query));
  const options = { supportNumber:config.supportNumber };
  router.use((_request,response,next)=>{ response.set('Cache-Control','no-store');next(); });
  router.get('/',limiter(60),async (_request,response)=>{
    const initial = await converse(null,'');
    response.json({ ...initial, ...options });
  });
  router.post('/',limiter(40),async (request,response)=>{
    const { text, state } = request.body ?? {};
    check(typeof text==='string' && text.trim().length>0 && text.length<=240);
    // Preview state is only a display cursor. Validate shape; revalidate every listing against live public eligibility.
    const previous = previewState(state);
    const result = await converse(previous,text);
    response.json({ ...result, ...options });
  });
  return router;
}

function previewState(state) {
  if (state==null) return null;
  const { locale, step, params, offset, ids, more } = state;
  check((locale===null || ['en-IN','te-IN','hi-IN'].includes(locale))
    && ['language','menu','search','results'].includes(step) && Number.isInteger(offset) && offset>=0 && offset<=297
    && Array.isArray(ids) && ids.length<=3 && ids.every(id=>Number.isInteger(id) && id>0 && id<=2147483647)
    && typeof more==='boolean');
  check(params===null || (typeof params==='object' && !Array.isArray(params)
    && Object.entries(params).length<=11 && Object.entries(params).every(([key,val])=>
      ['q','title','skills','category','location','type','mode','training','education','experience','feature'].includes(key)
      && typeof val==='string' && val.length<=100)));
  check(!more || (step==='results' && params!==null));
  return {locale,step,params,offset,ids,more};
}
