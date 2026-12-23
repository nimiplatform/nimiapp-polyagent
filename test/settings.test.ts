import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EngineSnapshot } from '../src/polyagent/engine.js';
import { newWorkspace, type Workspace } from '../src/polyagent/model.js';

// Load just the component for a static render. Node has no stylesheet loader.
const styles = registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    return nextLoad(url, context);
  },
});
const { Settings } = await import('../src/polyagent/App.js').finally(() => styles.deregister());

const localService = { state: 'stopped', mode: null, url: null, message: '本机服务未启动' } as const;
function settings(
  mode: 'paper' | 'keychain' | 'wallet' | Workspace,
  executor?: EngineSnapshot['executor'],
  paperOnly = false,
  connections: EngineSnapshot['connections'] = [],
) {
  const workspace = typeof mode === 'string' ? newWorkspace() : mode;
  if (typeof mode === 'string' && mode !== 'paper') {
    workspace.mode = 'live';
    workspace.signingMethod = mode;
    workspace.connectionRef = 'saved';
  }
  const snapshot: EngineSnapshot = {
    workspace, executor, agents: [], connections, account: null, quotes: {},
    busy: false, stage: '', error: '', agentError: '', connectionError: '',
  };
  const noCommands = async (): Promise<never> => assert.fail('unexpected command');
  return renderToStaticMarkup(createElement(Settings, {
    call: noCommands, run: noCommands, paperOnly, workspace, snapshot, busy: false,
  }));
}

test('without a local service, keep paper and wallet options and explain the external prerequisite', () => {
  for (const mode of ['paper', 'wallet', 'keychain'] as const) {
    const html = settings(mode);
    assert.match(html, /模拟交易/);
    assert.match(html, /连接钱包/);
    assert.match(html, /另行配置兼容的执行器/);
    assert.doesNotMatch(html, /导入私钥|签名私钥|Keychain|启动观察服务|启用实盘服务|停止本机服务|读取执行器配置|复制连接凭据/);
    if (mode !== 'paper') {
      assert.match(html, /核对已保存连接的账户/);
      assert.match(html, /Nimi Integration 连接/);
    }
    if (mode === 'wallet') assert.match(html, /检查钱包连接/);
    if (mode === 'keychain') {
      assert.match(html, /type="radio"[^>]*checked[^>]*><span><b>外部执行器签名/);
      assert.match(html, /value="saved" selected="">已保存的连接（暂不可用）/);
      assert.doesNotMatch(html, /连接浏览器钱包/);
    }
    if (mode === 'paper') assert.doesNotMatch(html, /外部执行器签名/);
  }
});

test('paper mode keeps the external signing choice and selects the original connection on return', () => {
  const workspace = newWorkspace();
  const connections = [
    { targetRef: 'other', displayName: 'Other executor' },
    { targetRef: 'saved', displayName: 'Original executor' },
  ] as EngineSnapshot['connections'];
  assert.match(settings(workspace, undefined, false, connections), /外部执行器签名/);
  workspace.signingMethod = 'keychain';
  workspace.connectionRef = 'saved';
  for (const mode of ['live', 'paper', 'live'] as const) {
    workspace.mode = mode;
    const html = settings(workspace, undefined, false, connections);
    assert.doesNotMatch(html, /导入私钥|签名私钥|Keychain|读取执行器配置|复制连接凭据|启动观察服务/);
    if (mode === 'paper') {
      assert.match(html, /type="radio"[^>]*checked[^>]*><span><b>模拟交易/);
      assert.match(html, /外部执行器签名/);
      assert.match(settings(workspace), /外部执行器签名/);
    } else {
      assert.match(html, /type="radio"[^>]*checked[^>]*><span><b>外部执行器签名/);
      assert.match(html, /value="saved" selected="">Original executor/);
      assert.doesNotMatch(html, /连接浏览器钱包|暂不可用/);
    }
  }
});

test('local service controls support either signing choice and only key import shows the form', () => {
  const key = settings('keychain', localService);
  const wallet = settings('wallet', localService);
  for (const html of [key, wallet]) {
    assert.match(html, /导入私钥/);
    assert.match(html, /启动观察服务/);
    assert.match(html, /读取执行器配置/);
  }
  assert.match(key, /表单会暂时接收私钥/);
  assert.match(key, /签名私钥/);
  assert.doesNotMatch(wallet, /签名私钥/);
  assert.match(wallet, /连接浏览器钱包/);
});

test('Agent review disclosure is visible even in the paper-only workbench', () => {
  const html = settings('paper', undefined, true);
  assert.match(html, /当前模式、策略参数.*敞口金额.*云端模型.*模型服务商/);
  assert.doesNotMatch(html, /连接钱包|导入私钥|交易服务|执行器|Nimi Integration 连接/);
});
