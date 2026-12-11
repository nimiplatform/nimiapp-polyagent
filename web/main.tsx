import { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  waitForNimiShell,
  type NimiAppScope,
  type NimiShellElement,
  type NimiShellEvents,
} from '@nimiplatform/app-shell';
import { NimiThemeProvider, TooltipProvider } from '@nimiplatform/kit/ui';
import '../src/styles.css';

const PaperWorkspace = lazy(() => import('./PaperWorkspace.js'));

function WebApp() {
  const [scope, setScope] = useState<NimiAppScope | null>(null);
  const [shellError, setShellError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let activeShell: NimiShellElement | null = null;
    const onScopeChange = (event: NimiShellEvents['nimi:scope-change']) => {
      setScope(event.detail.scope);
    };
    const onRevoked = () => {
      setScope(null);
    };

    void waitForNimiShell({ signal: controller.signal })
      .then((shell) => {
        if (controller.signal.aborted) return;
        activeShell = shell;
        setScope(shell.scope);
        shell.addEventListener('nimi:scope-change', onScopeChange);
        shell.addEventListener('nimi:revoked', onRevoked);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setShellError(error instanceof Error ? error.message : '未能打开模拟账本，请重新加载页面。');
      });

    return () => {
      controller.abort();
      activeShell?.removeEventListener('nimi:scope-change', onScopeChange);
      activeShell?.removeEventListener('nimi:revoked', onRevoked);
    };
  }, []);

  return (
    <div className="h-full min-h-0 overflow-hidden">
      {shellError ? (
        <p role="alert" className="p-6">
          {shellError}
        </p>
      ) : scope ? (
        <Suspense
          fallback={
            <p role="status" className="p-6">
              正在打开模拟账本…
            </p>
          }
        >
          <PaperWorkspace key={scope.viewKey} scope={scope} />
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
