import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EngineSnapshot } from '../src/polyagent/engine.js';
import { newWorkspace } from '../src/polyagent/model.js';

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
  mode: 'paper' | 'keychain' | 'wallet',
  executor?: EngineSnapshot['executor'],
  paperOnly = false,
) {
  const workspace = newWorkspace();
  if (mode !== 'paper') {
    workspace.mode = 'live';
    workspace.signingMethod = mode;
    workspace.connectionRef = 'saved';
  }
  const snapshot: EngineSnapshot = {
    workspace, executor, agents: [], connections: [], account: null, quotes: {},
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
      assert.match(html, /已保留原有的私钥签名设置/);
      assert.doesNotMatch(html, /连接浏览器钱包|type="radio"[^>]*checked/);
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
