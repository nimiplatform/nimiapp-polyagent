import test from 'node:test';
import assert from 'node:assert/strict';
import { createPolyAgentHost } from '../src-electron/business.js';
import { ExecutorManager } from '../src-electron/executor-manager.js';
import { PolyEngine } from '../src/polyagent/engine.js';

test('Host service stop and shutdown close the executor even when the ledger stop fails', async (t) => {
  let closes = 0;
  t.mock.method(PolyEngine.prototype, 'initialize', async () => {});
  t.mock.method(PolyEngine.prototype, 'stop', async () => {
    throw new Error('storage-unavailable');
  });
  t.mock.method(ExecutorManager.prototype, 'stop', async () => {
    closes++;
  });
  const host = createPolyAgentHost(
    () => {},
    async () => {},
    async () => {},
  );
  host.bind({
    storage: {},
    activity: { onOpenRequest: () => ({ stop: async () => {} }) },
  } as never);
  const snapshot = await host.handlers['polyagent.snapshot']({} as never);
  assert.equal(Object.hasOwn(snapshot as object, 'executor'), process.platform === 'darwin');
  await assert.rejects(
    host.handlers['polyagent.executor.stop']({} as never),
    /storage-unavailable/,
  );
  assert.equal(closes, 1);
  await assert.rejects(host.shutdown(), /storage-unavailable/);
  assert.equal(closes, 2);
});

test('Host invalidate unconditionally disposes engine, stops executor/activity, and blocks stale calls', async (t) => {
  let executorStops = 0;
  let engineDisposes = 0;
  let activityStops = 0;
  t.mock.method(PolyEngine.prototype, 'initialize', async () => {});
  t.mock.method(PolyEngine.prototype, 'dispose', () => {
    engineDisposes++;
  });
  t.mock.method(ExecutorManager.prototype, 'stop', async () => {
    executorStops++;
  });
  const host = createPolyAgentHost(
    () => {},
    async () => {},
    async () => {},
  );
  host.bind({
    storage: {},
    activity: {
      onOpenRequest: () => ({
        stop: async () => {
          activityStops++;
        },
      }),
    },
  } as never);
  await host.handlers['polyagent.snapshot']({} as never);
  host.invalidate();
  assert.equal(engineDisposes, 1);
  assert.equal(executorStops, 1);
  assert.equal(activityStops, 1);
  await assert.rejects(host.handlers['polyagent.snapshot']({} as never), /Nimi 连接尚未就绪/);
});
