import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { waitForNimiShell } from '@nimiplatform/app-shell';
import { NimiThemeProvider, TooltipProvider } from '@nimiplatform/kit/ui';
import {
  applyRevokedEvent,
  applyScopeChangeEvent,
  applySnapshotState,
  INITIAL_WEB_SESSION_VIEW_STATE,
  type WebSessionViewState,
} from '../src/polyagent/web-session-view.js';
import '../src/styles.css';

const PaperWorkspace = lazy(() => import('./PaperWorkspace.js'));

function WebApp() {
  const [sessionView, setSessionView] = useState<WebSessionViewState>(INITIAL_WEB_SESSION_VIEW_STATE);
  const [shellError, setShellError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void waitForNimiShell({ signal: controller.signal })
      .then((shell) => {
        if (controller.signal.aborted) return;
        const { signal } = controller;
        const syncSnapshot = () => {
          setSessionView((current) => applySnapshotState(current, shell.snapshot));
        };
        shell.addEventListener(
          'nimi:state-change',
          (event) => {
            setSessionView((current) => applySnapshotState(current, event.detail.snapshot));
          },
          { signal },
        );
        shell.addEventListener(
          'nimi:scope-change',
          (event) => {
            setSessionView((current) =>
              applyScopeChangeEvent(current, event.detail, shell.snapshot),
            );
          },
          { signal },
        );
        shell.addEventListener(
          'nimi:revoked',
          () => {
            setSessionView((current) => applyRevokedEvent(current));
          },
          { signal },
        );
        syncSnapshot();
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setShellError(error instanceof Error ? error.message : '未能打开模拟账本，请重新加载页面。');
      });

    return () => controller.abort();
  }, []);

  const view = sessionView.view;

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
