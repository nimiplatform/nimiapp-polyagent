import React from 'react';
import { createRoot } from 'react-dom/client';
import { createDesktopNimiAppSession } from '@nimiplatform/app-shell/runtime';
import { installNimiShellRuntimeBridge } from '@nimiplatform/kit/shell/renderer/bridge';
import { NimiThemeProvider, TooltipProvider } from '@nimiplatform/kit/ui';
import { App } from './shell/App.js';
import './styles.css';

installNimiShellRuntimeBridge();
const appSession = createDesktopNimiAppSession();

const rendererRoot = document.getElementById('root') as HTMLElement;
const reactRoot = createRoot(rendererRoot);
reactRoot.render(
  <React.StrictMode>
    <NimiThemeProvider scheme="light">
      <TooltipProvider>
        <App session={appSession} />
      </TooltipProvider>
    </NimiThemeProvider>
  </React.StrictMode>,
);

void appSession.start();
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    appSession.dispose();
    reactRoot.unmount();
  });
}
