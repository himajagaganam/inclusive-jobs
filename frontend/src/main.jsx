import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import { AccessibilityProvider } from './context/AccessibilityContext.jsx';
import './index.css';
import './i18n/index.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AccessibilityProvider><App /></AccessibilityProvider>
    </BrowserRouter>
  </StrictMode>,
);
