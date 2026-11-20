import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import {
  NimiAppAccessGate,
  NimiAccountControl,
  NimiAppSessionProvider,
  useNimiAppSession,
} from '@nimiplatform/kit/auth/app';
import { createWebNimiAppSession, type NimiRemoteAppConfig } from '@nimiplatform/kit/auth/app/web';
import { Button, NimiThemeProvider, TooltipProvider } from '@nimiplatform/kit/ui';
import '../src/styles.css';

declare const __NIMI_APP_WEB_CONFIG__: NimiRemoteAppConfig;

const PaperWorkspace = lazy(() => import('./PaperWorkspace.js'));
const session = createWebNimiAppSession(__NIMI_APP_WEB_CONFIG__);
function AccountBar() {
  const { snapshot, session } = useNimiAppSession();
  return (
    <header className="flex items-center justify-between gap-3 border-b px-5 py-3">
      <strong>PolyAgent · 模拟交易</strong>
      <div className="flex items-center gap-3">
        {snapshot.runtime.status === 'connected' && (
          <Button onClick={() => session.disconnectRuntime()}>断开主电脑</Button>
        )}
        <NimiAccountControl hideSignedOut language="zh" />
      </div>
    </header>
  );
}
const root = document.getElementById('root')!;
root.classList.add('nimi-workbench-host', 'nimi-ui-module--lab');
document.body.classList.add('nimi-ui-module--lab');
const reactRoot = createRoot(root);
reactRoot.render(
  <NimiThemeProvider accentPack="nimi-accent">
    <TooltipProvider>
      <NimiAppSessionProvider session={session}>
        <AccountBar />
        <NimiAppAccessGate
          title="连接主电脑，打开模拟交易工作台"
          language="zh"
          externalAccountControl
        >
          {(scope) => (
            <Suspense
              fallback={
                <p role="status" className="p-6">
                  正在打开模拟账本…
                </p>
              }
            >
              <PaperWorkspace key={scope.viewKey} scope={scope} />
            </Suspense>
          )}
        </NimiAppAccessGate>
      </NimiAppSessionProvider>
    </TooltipProvider>
  </NimiThemeProvider>,
);
void session.start();
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    session.dispose();
    reactRoot.unmount();
  });
