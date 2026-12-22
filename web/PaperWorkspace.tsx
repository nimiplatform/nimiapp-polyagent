import { useEffect, useState } from 'react';
import type { NimiAppScope } from '@nimiplatform/app-shell';
import { PolyAgentApp } from '../src/polyagent/App.js';
import { createPaperWorkbench } from '../src/polyagent/web-workbench.js';

let pendingLocalLockRelease: Promise<void> = Promise.resolve();

export default function PaperWorkspace({ scope }: { scope: NimiAppScope | null }) {
  const [workbench, setWorkbench] = useState<ReturnType<typeof createPaperWorkbench>>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!scope) return;
    setError('');
    const lifetime = new AbortController();
    const close = () => lifetime.abort();
    scope.signal.addEventListener('abort', close, { once: true });
    if (scope.signal.aborted) close();
    // The desktop Host owns a single writer. Two tabs would otherwise overwrite
    // the same workspace independently, including the stop-on-reopen update.
    const previousRelease = pendingLocalLockRelease;
    let releaseDone!: () => void;
    const currentRelease = new Promise<void>((resolve) => {
      releaseDone = resolve;
    });
    pendingLocalLockRelease = currentRelease;
    const open = async () => {
      try {
        await previousRelease;
        if (lifetime.signal.aborted) return;
        await navigator.locks.request(
          'polyagent-paper-workspace',
          { ifAvailable: true },
          async (lock) => {
            if (lifetime.signal.aborted) return;
            if (!lock) throw new Error('此浏览器已有模拟工作台。请关闭该标签页，再重新连接。');
            const session = createPaperWorkbench(scope.client, lifetime.signal);
            setWorkbench(session);
            await new Promise<void>((resolve) =>
              lifetime.signal.addEventListener('abort', () => resolve(), { once: true }),
            );
          },
        );
      } finally {
        releaseDone();
      }
    };
    void open().catch((reason) => {
      if (!lifetime.signal.aborted) setError(String(reason));
    });
    return () => {
      scope.signal.removeEventListener('abort', close);
      close();
    };
  }, [scope]);
  // A retained view keeps only the draft UI alive. The engine was disposed
  // on abort. A fresh ledger snapshot must arrive before any new action.
  return workbench ? (
    <>
      {error && <p role="alert">{error}</p>}
      <PolyAgentApp call={workbench.call} paperOnly connected={!!scope && !workbench.signal.aborted} />
    </>
  ) : error ? (
    <p role="alert" className="p-6">{error}</p>
  ) : (
    <p role="status" className="p-6">
      正在打开模拟账本…
    </p>
  );
}
