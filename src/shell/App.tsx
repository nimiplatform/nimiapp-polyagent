import type { NimiAppSession } from '@nimiplatform/app-shell';
import { NimiToaster } from '@nimiplatform/kit/ui';
import { invoke } from '@nimiplatform/kit/shell/renderer/bridge';
import { PolyAgentApp, type WorkbenchCall } from '../polyagent/App.js';
import { isSnapshotRevoked, resolveStableViewKey } from '../polyagent/web-session-view.js';
import { NimiShellContainer, useNimiAppSessionSnapshot } from './app-shell-host.js';

const desktopCall: WorkbenchCall = async <T,>(name: string, payload: Record<string, unknown> = {}) =>
  (await invoke(`polyagent.${name}`, payload)) as T;

export function App({ session }: { readonly session: NimiAppSession }) {
  const snapshot = useNimiAppSessionSnapshot(session);
  const connectedScope =
    snapshot.identity.status === 'signed-in' &&
    !isSnapshotRevoked(snapshot) &&
    snapshot.runtime.status === 'connected' &&
    !snapshot.runtime.scope.signal.aborted
      ? snapshot.runtime.scope
      : null;
  const viewKey = connectedScope
    ? resolveStableViewKey({ snapshot, scope: connectedScope })
    : null;

  return (
    <NimiShellContainer session={session} className="h-full min-h-0">
      {connectedScope && viewKey ? (
        <PolyAgentApp key={viewKey} call={desktopCall} />
      ) : null}
      <NimiToaster />
    </NimiShellContainer>
  );
}
