import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  waitForNimiShell,
  type NimiAppWebView,
} from '@nimiplatform/app-shell';
import { NimiThemeProvider, TooltipProvider } from '@nimiplatform/kit/ui';
import '../src/styles.css';

const PaperWorkspace = lazy(() => import('./PaperWorkspace.js'));

function WebApp() {
  const [view, setView] = useState<NimiAppWebView | null>(null);
  const [shellError, setShellError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void waitForNimiShell({ signal: controller.signal })
      .then((shell) => {
        if (controller.signal.aborted) return;
        const sync = () => {
          const { identity, pendingRevocation, webView } = shell.snapshot;
          setView(identity.status === 'signed-in' && !pendingRevocation ? webView : null);
        };
        const { signal } = controller;
        shell.addEventListener('nimi:state-change', sync, { signal });
        shell.addEventListener('nimi:scope-change', sync, { signal });
        shell.addEventListener('nimi:revoked', () => setView(null), { signal });
        sync();
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setShellError(error instanceof Error ? error.message : '未能打开模拟账本，请重新加载页面。');
      });

    return () => controller.abort();
  }, []);

  return (
    <div className="h-full min-h-0 overflow-hidden">
      {shellError ? (
        <p role="alert" className="p-6">
          {shellError}
        </p>
      ) : view ? (
        <Suspense
          fallback={
            <p role="status" className="p-6">
              正在打开模拟账本…
            </p>
          }
        >
          <PaperWorkspace key={view.viewKey} scope={view.scope} />
        </Suspense>
      ) : null}
    </div>
  );
}

const root = document.getElementById('root')!;
const reactRoot = createRoot(root);
reactRoot.render(
  <NimiThemeProvider scheme="light">
    <TooltipProvider>
      <WebApp />
    </TooltipProvider>
  </NimiThemeProvider>,
);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    reactRoot.unmount();
  });
}
