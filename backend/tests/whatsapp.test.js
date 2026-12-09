import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createCloudTransport, parseMessages, verifySignature, verifyToken, whatsappConfig } from '../src/services/whatsapp-cloud.js';
import { createConversation } from '../src/services/whatsapp-conversation.js';
import { filterJobs, parseFilters } from '../src/services/whatsapp-search.js';

test('verification compares raw bytes and rejects malformed tokens and signatures', () => {
  const raw = Buffer.from('{"message": "test"}');
  const signature = 'sha256='+createHmac('sha256','secret').update(raw).digest('hex');
  assert.equal(verifySignature(raw,signature,'secret'),true);
  assert.equal(verifySignature(Buffer.from('{"message":"test"}'),signature,'secret'),false);
  assert.equal(verifySignature(raw,'sha256=bad','secret'),false);
  assert.equal(verifySignature(raw,undefined,'secret'),false);
  assert.equal(verifyToken('correct','correct'),true);
  assert.equal(verifyToken(['correct'],'correct'),false);
  assert.equal(verifyToken('wrong','correct'),false);
});

test('only recent incoming messages for the configured business number are parsed', () => {
  const now = Date.now();
  const event = { messaging_product:'whatsapp', metadata:{ phone_number_id:'123' },
    messages:[{ id:'wamid.test', from:'15551234567', timestamp:String(Math.floor(now/1000)), type:'image' }] };
  const payload = {object:'whatsapp_business_account',entry:[{changes:[
    {field:'messages',value:{...event,metadata:{phone_number_id:'999'}}},
    {field:'messages',value:event},
  ]}]};
  assert.equal(parseMessages(payload,'123',now).length,1);
  assert.equal(parseMessages(payload,'123',now)[0].text,null);
  assert.equal(parseMessages(payload,'123',now+24*3600000).length,0);
  assert.deepEqual(parseMessages({object:'different',entry:payload.entry},'123'),[]);
});

test('configuration fails closed, yet independently permits valid click-to-chat numbers', async () => {
  const config = whatsappConfig({WHATSAPP_ENABLED:'true',WHATSAPP_SUPPORT_NUMBER:'+15551234567',PUBLIC_APP_URL:'https://example.invalid'});
  assert.equal(config.enabled,false);
  assert.equal(config.supportNumber,'15551234567');
  assert.equal(whatsappConfig({PUBLIC_APP_URL:'https://example.invalid/path'}).base,null);
  assert.equal(whatsappConfig({PUBLIC_APP_URL:'https://user:secret@example.invalid'}).base,null);
  for (const [messaging,status] of [[{config:whatsappConfig({})},404],[{config},503]]) {
    const server=createApp(undefined,undefined,undefined,undefined,messaging).listen(0,'127.0.0.1');
    try {
      const address=server.address() ?? (await new Promise(resolve=>server.once('listening',()=>resolve(server.address()))));
      assert.equal((await fetch('http://127.0.0.1:'+address.port+'/api/webhooks/whatsapp')).status,status);
      assert.equal((await fetch('http://127.0.0.1:'+address.port+'/api/whatsapp/preview')).status,200);
    } finally { await new Promise(resolve=>server.close(resolve)); }
  }
});

test('transport uses the configured Graph API route and reports mocked failures', async () => {
  const config={version:'v99.0',phoneId:'123',accessToken:'fixture-only'};
  let request;
  const transport=createCloudTransport(config,async (...args)=>{request=args;return {ok:true};});
  await transport.send('15551234567',{lines:['Fixture response'],links:[{label:'Site',href:'https://example.invalid/'}]});
  assert.equal(request[0],'https://graph.facebook.com/v99.0/123/messages');
  assert.deepEqual(JSON.parse(request[1].body).text,{body:'Fixture response\nSite: https://example.invalid/', preview_url:false});
  await assert.rejects(createCloudTransport(config,async()=>({ok:false})).send('15551234567',{lines:[],links:[]}),/transport failed/);
});

test('structured filters validate input and require confirmed facilities', () => {
  assert.deepEqual(parseFilters('location=హైదరాబాద్; experience=०; training=yes'),{location:'Hyderabad',experience:'०',training:'yes'});
  assert.equal(parseFilters('category=__proto__'),null);
  assert.equal(parseFilters('type=part_time; type=full_time'),null);
  assert.equal(parseFilters('experience=123'),null);
  const [base]=[{id:1,location:'Hyderabad',education_level:'none',training_available:true,min_years_experience:0,
    accessibility_features:[{name:'Wheelchair access',status:'unknown'}]}];
  assert.deepEqual(filterJobs([base],{education:'none',experience:'౦',training:'yes'}),[base]);
  assert.deepEqual(filterJobs([base],{feature:'Wheelchair access'}),[]);
});

test('menu recovery, numeric Hindi and Telugu, secure handoffs and reset', async () => {
  const converse=createConversation({search:async()=>({jobs:[],more:false}), detail:async()=>null},'https://example.invalid');
  const initial=await converse(null,'Hello');
  assert.match(initial.response.lines[0],/Welcome/);
  const te=await converse(initial.state,'౨');
  assert.equal(te.response.locale,'te-IN');
  assert.match(te.response.lines[0],/ఉద్యోగ/);
  const localization=await converse(te.state,'5');
  assert.match(localization.response.lines[0],/స్వాగతం/);
  const hi=await converse(localization.state,'३');
  assert.equal(hi.response.locale,'hi-IN');
  const handoff=await converse(hi.state,'२');
  assert.equal(handoff.response.links[0].href,'https://example.invalid/seeker/dashboard?view=applications');
  assert.equal((await converse(hi.state,'https://untrusted.invalid')).response.links.length,0);
  assert.equal((await converse(hi.state,'रीसेट')).state.locale,null);
});
