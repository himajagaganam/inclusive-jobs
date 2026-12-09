import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import { AccessibilityProvider } from './context/AccessibilityContext.jsx';
import './index.css';
import { localeReady } from './i18n/index.js';

const root = createRoot(document.getElementById('root'));
root.render(<p role="status">Loading…</p>);
localeReady.then(() => root.render(
  <StrictMode>
    <BrowserRouter>
      <AccessibilityProvider><App /></AccessibilityProvider>
    </BrowserRouter>
  </StrictMode>,
)).catch(() => root.render(<p role="alert">Unable to load InclusiveJobs. Reload the page to try again.</p>));
