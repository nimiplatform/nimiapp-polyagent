import { WorkbenchRuntimeGate } from '../workbench-core/index.js';
import { NimiToaster } from '@nimiplatform/kit/ui';
import { PolyAgentApp, type WorkbenchCall } from '../polyagent/App.js';
import { invoke } from '@nimiplatform/kit/shell/renderer/bridge';
import {
  appTitle,
  clearTargetRuntimeGate,
  resolveTargetRuntimeGate,
  targetRuntimeGateCopy,
  targetRuntimeGateErrorMessage,
} from './workbench-target-adapter.js';

const desktopCall: WorkbenchCall = async <T,>(name: string, payload: Record<string, unknown> = {}) =>
  (await invoke(`polyagent.${name}`, payload)) as T;

export function App() {
  return (
    <>
      <WorkbenchRuntimeGate
        appTitle={appTitle}
        copy={targetRuntimeGateCopy}
        resolve={resolveTargetRuntimeGate}
        clear={clearTargetRuntimeGate}
        toErrorMessage={targetRuntimeGateErrorMessage}
      >
        <PolyAgentApp call={desktopCall} />
      </WorkbenchRuntimeGate>
      <NimiToaster />
    </>
  );
}
