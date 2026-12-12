import type { NimiAppRuntimeClient } from '@nimiplatform/sdk/app';
import { PolyEngine } from './engine.js';
import type { WorkbenchCall } from './App.js';

export function createPaperWorkbench(client: NimiAppRuntimeClient, signal: AbortSignal) {
  signal.throwIfAborted();
  const { agentWork, storage, activity } = client;
  const engine = new PolyEngine({ agentWork, storage, activity });
  signal.addEventListener('abort', () => engine.dispose(), { once: true });

  async function execute(name: string, payload: Record<string, unknown>) {
    signal.throwIfAborted();
    await engine.initialize();
    signal.throwIfAborted();
    if (name !== 'snapshot' && name !== 'export') engine.check();
    switch (name) {
      case 'snapshot':
        return engine.snapshot();
      case 'export':
        return JSON.stringify(engine.snapshot().workspace, null, 2);
      case 'services':
        return engine.refreshServices();
      case 'configure':
        return engine.configure(payload.input as Parameters<PolyEngine['configure']>[0]);
      case 'start':
        return engine.start();
      case 'stop':
        return engine.stop();
      case 'scan': {
        if (engine.busy) throw new Error('上一轮仍在进行');
        void engine.scan(engine.workspace?.running === true).catch((error) => engine.report(error));
        return;
      }
      case 'close': {
        if (engine.busy) throw new Error('请先停止当前扫描');
        if (typeof payload.id !== 'string' || !payload.id) throw new Error('未选择模拟持仓');
        return engine.closePosition(payload.id);
      }
      case 'dismiss-error':
        engine.error = '';
        return;
      default:
        throw new Error('此操作仅可在桌面端使用');
    }
  }
  const call: WorkbenchCall = async <T>(name: string, payload: Record<string, unknown> = {}) => {
    const result = await execute(name, payload);
    signal.throwIfAborted();
    return result as T;
  };
  return { call, signal };
}
