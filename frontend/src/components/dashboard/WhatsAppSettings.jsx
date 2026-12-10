import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { notificationCategories } from '../../../../shared/whatsapp-notifications.mjs';
import { languages } from '../../i18n/index.js';
import { useDashboardAction, useDashboardData } from '../../hooks/useDashboardData.js';
import { dashboardRequest } from '../../services/dashboard.js';
import Status from '../ui/Status.jsx';
import { Field, FormMessage } from './DashboardControls.jsx';

const endpoint='/seeker/whatsapp';
const statuses={pending:'Waiting to send',sending:'Sending',sent:'Accepted by WhatsApp',delivered:'Delivered',
  failed:'Message delivery failed',cancelled:'Cancelled'};

function SettingsForm({current,configured,action,reload}) {
  const {t}=useTranslation();
  const [enabled,setEnabled]=useState(Boolean(current.enabled_at));
  const [language,setLanguage]=useState(current.language);
  const [categories,setCategories]=useState(current.categories);
  const [consent,setConsent]=useState(false);
  function save(event){
    event.preventDefault();
    action.run(async()=>{
      await dashboardRequest(endpoint,{method:'PUT',data:{enabled,language,categories,confirm:consent}});
      reload();
    },'WhatsApp preferences saved.');
  }
  return <form onSubmit={save} className="stage5-form">
    <label className="check-field"><input type="checkbox" checked={enabled} disabled={!configured && !enabled}
      onChange={event=>{setEnabled(event.target.checked);setConsent(false);}} />{t('Enable WhatsApp notifications')}</label>
    <Field label="Notification language">{id=><select id={id} value={language} onChange={event=>setLanguage(event.target.value)}>
      {Object.entries(languages).map(([key,label])=><option key={key} value={key} lang={key}>{label}</option>)}
    </select>}</Field>
    <fieldset><legend>{t('Notification categories')}</legend>
      {Object.entries(notificationCategories).map(([key,label])=><label key={key} className="check-field">
        <input type="checkbox" checked={categories.includes(key)} onChange={event=>setCategories(items=>
          event.target.checked ? [...items,key] : items.filter(item=>item!==key))} />{t(label)}
      </label>)}
    </fieldset>
    {enabled && <label className="check-field"><input type="checkbox" checked={consent} required
      onChange={event=>setConsent(event.target.checked)} />{t('I agree to receive the selected private updates on WhatsApp.')}</label>}
    <button type="submit" className="button button-primary" disabled={action.busy || (enabled && (!consent || !categories.length || !configured))}>
      {t('Save notification preferences')}
    </button>
  </form>;
}

export default function WhatsAppSettings(){
  const {t,i18n}=useTranslation();
  const state=useDashboardData(endpoint);
  const action=useDashboardAction();
  const [url,setUrl]=useState('');
  const [unlink,setUnlink]=useState(false);
  const {current,configured,recent} = state.data ?? {};
  async function start(event){
    event.preventDefault();
    const form=event.currentTarget;
    const values=new FormData(form);
    action.run(async()=>{
      const result=await dashboardRequest(endpoint+'/link',{method:'POST',data:{
        phone:values.get('phone'),language:current?.language ?? i18n.resolvedLanguage,confirm:values.has('confirm'),
      }});
      setUrl(result.verificationUrl);
      form.reset();
      state.reload();
    },'Verification started.');
  }
  function remove(){
    action.run(async()=>{
      await dashboardRequest(endpoint,{method:'DELETE',data:{confirm:true}});
      setUrl('');setUnlink(false);state.reload();
    },'WhatsApp number unlinked.');
  }
  const pending=current && Date.parse(current.challenge_expires_at)>Date.now();
  const status=!current?'Phone number not linked':pending?'Verification pending':!current.verified_at?
    'Verification expired':current.enabled_at && configured?'WhatsApp notifications enabled':'Verified number, notifications off';
  return <section className="card detail-card stage5-panel stage5-form">
    <h2>{t('WhatsApp notifications')}</h2>
    <p>{t('Linking is optional. Messages link to your private application page and omit accommodation details. Reply STOP to opt out.')}</p>
    <FormMessage action={action}/>
    {state.error && <Status kind="error" title={t(state.error)} onRetry={state.reload}/>}
    {state.loading && <Status kind="loading"/>}
    {state.data && <>
      <p role="status">{t(status)} {current && <span>{t('Number ending in {{digits}}',{digits:current.last_four})}</span>}</p>
      {!configured && <p>{t('WhatsApp notifications are not configured.')}</p>}
      {configured && <form className="stage5-form" onSubmit={start}>
        <Field label="WhatsApp phone with country code">{id=><input type="tel" id={id} name="phone" autoComplete="tel" maxLength={32} required/>}</Field>
        <label className="check-field"><input type="checkbox" required name="confirm"/>
          {t(current ? 'I understand linking a number turns off the current notifications.' : 'I confirm that I want to link this phone number.')}
        </label>
        <button type="submit" className="button button-outline" disabled={action.busy}>{t(current?'Update number or restart verification':'Start WhatsApp verification')}</button>
      </form>}
      {pending && url && <div><p>{t('Open WhatsApp and send the prepared message from the number you entered. Return here and refresh the status.')}</p>
        <a href={url} target="_blank" rel="noopener noreferrer" className="button button-outline">{t('Open WhatsApp to verify')}</a></div>}
      {pending && <button type="button" className="button button-outline" onClick={state.reload}>{t('Refresh verification status')}</button>}
      {current?.verified_at && <SettingsForm current={current} configured={configured} action={action} reload={state.reload}/>}
      {current && <div>
        {!unlink ? <button type="button" className="button button-outline" onClick={()=>setUnlink(true)}>{t('Unlink WhatsApp number')}</button>
          : <div className="button-row"><p>{t('Confirm that you want to unlink this number.')}</p>
            <button type="button" className="button button-primary" disabled={action.busy} onClick={remove}>{t('Confirm unlink')}</button>
            <button type="button" className="button button-outline" onClick={()=>setUnlink(false)}>{t('Cancel')}</button></div>}
      </div>}
      {!!recent?.length && <section><h3>{t('Recent WhatsApp delivery status')}</h3><ul>
        {recent.map((item,index)=><li key={index}>{t(statuses[item.status])} · {new Intl.DateTimeFormat(i18n.resolvedLanguage,{
          dateStyle:'medium',timeStyle:'short',
        }).format(new Date(item.updated_at))}</li>)}
      </ul></section>}
    </>}
  </section>;
}
