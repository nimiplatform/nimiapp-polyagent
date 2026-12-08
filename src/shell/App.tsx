import type { NimiAppSession } from '@nimiplatform/app-shell';
import { NimiToaster } from '@nimiplatform/kit/ui';
import { invoke } from '@nimiplatform/kit/shell/renderer/bridge';
import { PolyAgentApp, type WorkbenchCall } from '../polyagent/App.js';
import { appId, appTitle } from './auth/app-identity.js';
import { NimiShellContainer, useNimiAppSessionSnapshot } from './app-shell-host.js';

const desktopCall: WorkbenchCall = async <T,>(name: string, payload: Record<string, unknown> = {}) =>
  (await invoke(`polyagent.${name}`, payload)) as T;

export function App({ session }: { readonly session: NimiAppSession }) {
  const snapshot = useNimiAppSessionSnapshot(session);
  const connectedScope =
    snapshot.identity.status === 'signed-in' && snapshot.runtime.status === 'connected'
      ? snapshot.runtime.scope
      : null;

  return (
    <NimiShellContainer
      session={session}
      appId={appId}
      displayName={appTitle}
      surfaceTone="light"
      className="h-full min-h-0"
    >
      {connectedScope ? (
        <PolyAgentApp
          key={connectedScope.viewKey}
          call={desktopCall}
          headerTrailing={<nimi-status-pill variant="compact" align="end" />}
        />
      ) : null}
      <NimiToaster />
    </NimiShellContainer>
  );
}
