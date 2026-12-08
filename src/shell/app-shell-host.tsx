import { useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import type {
  NimiAppSession,
  NimiAppSessionSnapshot,
  NimiShellBootstrap,
  NimiShellElement,
} from '@nimiplatform/app-shell';
import { registerNimiShellElements } from '@nimiplatform/app-shell/runtime';

function resolveProjectedShellBootstrap(session: NimiAppSession): NimiShellBootstrap {
  const projected =
    typeof __NIMI_APP_SHELL_BOOTSTRAP__ !== 'undefined' ? __NIMI_APP_SHELL_BOOTSTRAP__ : undefined;
  if (!projected) {
    throw new Error('Missing build-time __NIMI_APP_SHELL_BOOTSTRAP__ projected from nimi.app.yaml.');
  }
  return {
    ...projected,
    ...(session.officialWebBaseUrl ? { officialWebBaseUrl: session.officialWebBaseUrl } : {}),
    carrier: projected.carrier ?? 'native',
  };
}

export function useNimiAppSessionSnapshot(session: NimiAppSession): NimiAppSessionSnapshot {
  return useSyncExternalStore(
    (onStoreChange) => session.subscribe(onStoreChange),
    () => session.getSnapshot(),
    () => session.getSnapshot(),
  );
}

export function NimiShellContainer({
  session,
  className = 'flex h-full min-h-0 flex-col',
  children,
}: {
  readonly session: NimiAppSession;
  readonly className?: string;
  readonly children?: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<NimiShellElement | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    registerNimiShellElements();

    const doc = container.ownerDocument;
    let createdBootstrapScript: HTMLScriptElement | null = null;
    if (!doc.getElementById('nimi-shell-bootstrap')) {
      const bootstrap = resolveProjectedShellBootstrap(session);
      const script = doc.createElement('script');
      script.id = 'nimi-shell-bootstrap';
      script.type = 'application/json';
      script.textContent = JSON.stringify(bootstrap);
      (doc.head ?? doc.documentElement).appendChild(script);
      createdBootstrapScript = script;
    }

    const shell = doc.createElement('nimi-shell') as NimiShellElement;
    shell.attachSession(session, { autoStart: false });
    container.prepend(shell);
    shellRef.current = shell;

    return () => {
      shellRef.current = null;
      shell.remove();
      createdBootstrapScript?.remove();
    };
  }, [session]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
