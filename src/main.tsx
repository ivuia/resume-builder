import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerBundledFonts } from './styles/fonts';
import './styles/app.css';
import './styles/editor.css';
import './styles/document.css';
import './styles/blocks.css';
import './styles/print.css';

registerBundledFonts();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
