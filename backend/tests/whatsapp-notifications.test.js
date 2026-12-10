import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizePhone, notificationCrypto } from '../src/services/whatsapp-preferences.js';
import { notificationMessage, notificationType } from '../../shared/whatsapp-notifications.mjs';
import { createCloudTransport, parseReceipts, whatsappConfig } from '../src/services/whatsapp-cloud.js';

test('phone normalization and authenticated encryption preserve only the canonical international number',()=>{
  const phone=normalizePhone('+91 (98765) 43210');
  assert.equal(phone,'919876543210');
  assert.throws(()=>normalizePhone('09876543210'));
  assert.throws(()=>normalizePhone('+919876543210 ext. 123'));
  const crypto=notificationCrypto('b1'.repeat(32));
  const sealed=crypto.seal(phone);
  assert.equal(crypto.open(sealed),phone);
  assert.notEqual(crypto.seal(phone),sealed);
  assert.notEqual(crypto.hash(phone),phone);
  assert.throws(()=>notificationCrypto('b2'.repeat(32)).open(sealed));
  assert.equal(whatsappConfig({}).notificationsEnabled,false);
});

test('all mapped events have language-specific text without private application fields',()=>{
  const events=[
    ['application_submitted',{},'applications'],['application_updated',{status:'under_review'},'applications'],
    ['application_updated',{status:'shortlisted'},'applications'],['application_selected',{},'applications'],
    ['application_rejected',{},'applications'],['interview_updated',{change:'interview_scheduled'},'interviews'],
    ['interview_updated',{change:'interview_rescheduled'},'interviews'],['interview_updated',{change:'interview_cancelled'},'interviews'],
    ['offer_received',{},'offers'],['offer_accepted',{},'offers'],['accommodation_updated',{},'accommodations'],
  ];
  for (const [event,params,category] of events){
    const type=notificationType(event,params);
    assert.equal(type.category,category);
    const messages=['en-IN','te-IN','hi-IN'].map(locale=>notificationMessage(type.type,locale,7));
    assert.deepEqual(messages.map(item=>item.language),['en','te','hi']);
    assert.equal(new Set(messages.map(item=>item.status)).size,3);
    assert.ok(messages.every(item=>item.applicationId==='7'));
  }
  assert.equal(notificationType('application_received',{}),null);
  assert.equal(notificationType('application_updated',{status:'withdrawn'}),null);
  assert.doesNotMatch(notificationMessage('accommodation_updated','en-IN',7).status,/accommodation/i);
});

test('Cloud transport sends an approved template and dynamic authenticated page suffix',async()=>{
  let request;
  const config={version:'v99.0',phoneId:'123',accessToken:'fixture-only',notificationTemplate:'application_update'};
  const transport=createCloudTransport(config,async (...args)=>{
    request=args;
    return {ok:true,json:async()=>({messages:[{id:'wamid.accepted'}]})};
  });
  assert.equal(await transport.sendTemplate('15551234567',notificationMessage('offer_received','hi-IN',57),'fixture-token'),'wamid.accepted');
  const data=JSON.parse(request[1].body);
  assert.equal(request[0],'https://graph.facebook.com/v99.0/123/messages');
  assert.equal(data.type,'template');assert.equal(data.template.language.code,'hi');
  assert.equal(data.template.components[1].parameters[0].text,'57');
  assert.equal(data.biz_opaque_callback_data,'fixture-token');
  const receipt=(phone_number_id)=>({object:'whatsapp_business_account',entry:[{changes:[
    {field:'messages',value:{messaging_product:'whatsapp',metadata:{phone_number_id},statuses:[{id:'wamid.accepted',status:'delivered'}]}}
  ]}]});
  assert.equal(parseReceipts(receipt('456'),'123').length,0);
  assert.deepEqual(parseReceipts(receipt('123'),'123'),[{id:'wamid.accepted',status:'delivered',token:null}]);
});
