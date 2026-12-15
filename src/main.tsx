import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerBundledFonts } from './styles/fonts';
import { applyUiTheme, watchSystemTheme } from './ui/theme';
import './styles/tailwind.css';
import './styles/app.css';
import './styles/editor.css';
import './styles/document.css';
import './styles/blocks.css';
import './styles/motion.css';
import './styles/print.css';

applyUiTheme(); // before the first render, so there is no flash of the wrong theme
watchSystemTheme();
registerBundledFonts();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
