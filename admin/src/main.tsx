import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { applyThemeChoice, getThemeChoice } from './lib/theme';

// Apply the saved theme before anything is drawn, so there is no flash of the wrong colours.
applyThemeChoice(getThemeChoice());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);