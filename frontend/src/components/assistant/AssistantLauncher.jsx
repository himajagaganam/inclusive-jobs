import { lazy, Suspense, useRef, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const AssistantPanel = lazy(() => import('./AssistantPanel.jsx'));

export default function AssistantLauncher() {
  const { t } = useTranslation();
  const dialog = useRef(null);
  const opener = useRef(null);
  const [open,setOpen] = useState(false);
  return <>
    <button ref={opener} className="button button-outline" type="button" aria-haspopup="dialog"
      onClick={()=>{dialog.current.showModal();setOpen(true);}}>
      <MessageCircle size={18} aria-hidden="true" />{t('Job assistant')}
    </button>
    <dialog ref={dialog} className="access-dialog assistant-dialog" aria-labelledby="assistant-title"
      onClose={()=>{setOpen(false);opener.current?.focus();}}>
      <div className="access-dialog-heading">
        <h2 id="assistant-title">{t('Job assistant')}</h2>
        <button className="button button-outline" type="button" onClick={()=>dialog.current.close()}>
          <X size={18} aria-hidden="true" /><span className="sr-only">{t('Close')}</span>
        </button>
      </div>
      {open && <Suspense fallback={<p role="status">{t('Loading…')}</p>}>
        <AssistantPanel close={()=>dialog.current.close()} />
      </Suspense>}
    </dialog>
  </>;
}
