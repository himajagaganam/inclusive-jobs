import { whatsappText } from '../../../shared/whatsapp-messages.mjs';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import Status from '../components/ui/Status.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { dashboardRequest } from '../services/dashboard.js';

const endpoint = '/whatsapp/preview';

export default function WhatsAppPage() {
  const { t } = useTranslation();
  const [message,setMessage] = useState('');
  const [session,setSession] = useState(null);
  const [history,setHistory] = useState([]);
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const input = useRef(null);
  const lastActive = useRef(0);
  usePageTitle(t('WhatsApp preview'));

  useEffect(()=>{
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    dashboardRequest(endpoint,{signal:controller.signal}).then(result=>{
      setSession(result);
      setHistory([{response:result.response}]);
      lastActive.current = Date.now();
    }).catch(()=>{if(!controller.signal.aborted) setError(true);})
      .finally(()=>{if(!controller.signal.aborted) setBusy(false);});
    return ()=>controller.abort();
  },[attempt]);

  async function send(event) {
    event.preventDefault();
    const text = message.trim();
    if (!text || busy || !session) return;
    setBusy(true);
    setError(false);
    try {
      const state = Date.now()-lastActive.current < 30*60000 ? session.state : null;
      const result = await dashboardRequest(endpoint,{method:'POST',data:{text,state}});
      setSession(result);
      setHistory(current=>[...current.slice(-22),{text},{response:result.response}]);
      lastActive.current = Date.now();
      setMessage('');
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  function reset() {
    setMessage('');
    setHistory([]);
    setSession(null);
    setAttempt(attempt+1);
    input.current?.focus();
  }

  return <div className="container section"><section className="whatsapp-preview stage5-form">
    <h1 className="page-heading">{t('WhatsApp preview')}</h1>
    <p>{t('This simulation searches real job listings. Messages stay in this preview and are never sent to WhatsApp.')}</p>
    <p>{t('Do not enter phone numbers, medical information or other private details.')}</p>
    <div className="whatsapp-history" role="log" aria-label={t('Conversation')} aria-live="polite" aria-relevant="additions text">
      <ol role="list" className="whatsapp-history">{history.map(({text,response},index)=><li key={index+'-'+(text??response.lines[0]??'link')}
        className={'card detail-card '+(response ? 'whatsapp-system' : 'whatsapp-user')} dir="auto" lang={response?.locale}>
        {response ? <>
          {response.lines.map((line,lineIndex)=><p key={lineIndex}>{line}</p>)}
          {response.links.length>0 && <ul>{response.links.map(link=><li key={link.href}>
            <Link className="card-link" to={link.href}>{link.label}</Link>
          </li>)}</ul>}
        </> : <p>{text}</p>}
      </li>)}</ol>
    </div>
    {busy && <Status kind="loading" />}
    {error && <Status kind="error" title={t('The preview could not load. Try again.')}
      onRetry={!session ? reset : undefined} />}
    <form onSubmit={send} className="stage5-form">
      <label className="field">{t('Your message')}
        <input ref={input} value={message} maxLength={240} required
          onChange={event=>setMessage(event.target.value)} />
      </label>
      <div className="button-row">
        <button type="submit" className="button button-primary" disabled={!session || busy}>{t('Send message')}</button>
        <button type="button" className="button button-outline" onClick={reset} disabled={busy}>{t('Reset conversation')}</button>
      </div>
    </form>
    {session && (session.supportNumber ? <aside className="card detail-card">
      <p>{t('This link opens WhatsApp with a message you can edit and send.')}</p>
      <a className="button button-outline" href={'https://wa.me/'+session.supportNumber+'?text='
        +encodeURIComponent(session.state.locale ? whatsappText(session.state.locale,'Hello, I would like employment assistance from InclusiveJobs.')
          : t('Hello, I would like employment assistance from InclusiveJobs.'))}>{t('Contact support on WhatsApp')}</a>
    </aside> : <p>{t('A WhatsApp support number is not configured.')}</p>)}
  </section></div>;
}
