import { AlertCircle, Inbox } from 'lucide-react';

export default function Status({ kind = 'empty', title, children, onRetry }) {
  const error = kind === 'error';
  const Icon = error ? AlertCircle : Inbox;
  if (kind === 'loading') {
    return <div className="status-panel" role="status"><span className="spinner" />{title || 'Loading…'}</div>;
  }

  return (
    <div className="status-panel">
      <Icon size={24} aria-hidden="true" />
      <p className="font-bold" role={error ? 'alert' : undefined}>{title}</p>
      {children && <p className="muted">{children}</p>}
      {onRetry && <button className="button button-outline" type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}
