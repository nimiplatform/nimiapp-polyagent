import assert from 'node:assert/strict';
import test from 'node:test';
import type { NimiAppRuntimeClient } from '@nimiplatform/sdk/app';
import { createPaperWorkbench } from '../src/polyagent/web-workbench.js';
import { newWorkspace } from '../src/polyagent/model.js';
import type { EngineSnapshot } from '../src/polyagent/engine.js';

test('Web reconnect reads the paper ledger stopped and cannot use desktop commands', async () => {
  const stored = newWorkspace();
  stored.running = true;
  stored.armedAt = new Date().toISOString();
  stored.paper.cashUsd = 87.25;
  let bytes = new TextEncoder().encode(JSON.stringify(stored));
  let revision = 'initial';
  const client = {
    agentWork: { listReferences: async () => [] },
    storage: {
      assets: {
        list: async () => ({ assets: [{ relativePath: 'polyagent/workspace.json' }] }),
        read: async () => ({
          asset: { sizeBytes: bytes.length, sha256: revision },
          body: [bytes],
        }),
        write: async ({ body, expectedSha256 }: { body: Uint8Array; expectedSha256: string }) => {
          if (expectedSha256 !== revision) throw new Error('APP_STORAGE_CONTENT_CONFLICT');
          bytes = new Uint8Array(body);
          revision = 'updated-' + revision;
          return { sha256: revision };
        },
      },
    },
    activity: {},
    get integration() {
      throw new Error('Web must not acquire a trading connection');
    },
  } as unknown as NimiAppRuntimeClient;

  const first = new AbortController();
  const initial = createPaperWorkbench(client, first.signal);
  assert.equal(initial.signal, first.signal);
  const snapshot = await initial.call<EngineSnapshot>('snapshot');
  assert.equal(snapshot.workspace!.running, false);
  assert.equal(snapshot.workspace!.paper.cashUsd, 87.25);
  await assert.rejects(initial.call('executor.start'), /仅可在桌面端/);
  await assert.rejects(
    initial.call('configure', {
      input: {
        mode: 'live',
        signingMethod: 'keychain',
        policy: stored.policy,
        agentBinding: null,
        connectionRef: null,
        liveLimitsConfirmed: true,
        notifyHome: false,
      },
    }),
    /网页版只支持模拟交易/,
  );
  revision = 'other-writer';
  stored.paper.cashUsd = 68;
  bytes = new TextEncoder().encode(JSON.stringify(stored));
  await assert.rejects(initial.call('stop'), /APP_STORAGE_CONTENT_CONFLICT/);
  assert.match((await initial.call<EngineSnapshot>('snapshot')).error, /重新连接/);
  await assert.rejects(initial.call('scan'), /失效/);
  first.abort();
  assert.equal(initial.signal.aborted, true);
  await assert.rejects(initial.call('snapshot'), { name: 'AbortError' });
  await assert.rejects(initial.call('start'), { name: 'AbortError' });
  const second = new AbortController();
  try {
    const fresh = createPaperWorkbench(client, second.signal);
    assert.equal(fresh.signal.aborted, false);
    const reopened = await fresh.call<EngineSnapshot>('snapshot');
    assert.equal(reopened.workspace!.armedAt, null);
    assert.equal(reopened.workspace!.paper.cashUsd, 68);
    assert.deepEqual(reopened.workspace!.paper.orders, []);
  } finally {
    second.abort();
  }
});

test('connection loss during the initial ledger read prevents any stale write', async () => {
  const scope = new AbortController();
  let writes = 0;
  const client = {
    storage: {
      assets: {
        async list() {
          scope.abort();
          return { assets: [] };
        },
        async write() {
          writes++;
        },
      },
    },
  } as unknown as NimiAppRuntimeClient;
  await assert.rejects(createPaperWorkbench(client, scope.signal).call('snapshot'));
  assert.equal(writes, 0);
});
