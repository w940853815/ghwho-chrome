import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/background.js', import.meta.url), 'utf8');
const url = 'https://github.com/example/repo/pull/1?notification_referrer_id=NT_test#issuecomment-123';
const message = { type: 'ghwho:open-notification', id: 'NT_test', url };
const sender = { id: 'extension', frameId: 0, tab: { id: 7, windowId: 3 }, url: 'https://github.com/notifications?query=is%3Aunread' };

for (const namespace of ['chrome', 'browser']) {
  test(`${namespace}: opens one inactive tab with its original URL and reports failures`, async () => {
    let listener;
    const created = [];
    const api = {
      runtime: { id: 'extension', onMessage: { addListener(fn) { listener = fn; } } },
      tabs: { async create(options) { created.push(options); } },
    };
    vm.runInNewContext(source, { [namespace]: api, URL });
    const send = (msg = message, from = sender) => new Promise(resolve => {
      assert.equal(listener(msg, from, resolve), true);
    });
    assert.equal((await send()).ok, true);
    assert.deepEqual(JSON.parse(JSON.stringify(created)), [{ url, active: false, windowId: 3, openerTabId: 7 }]);
    for (const invalid of [
      { ...message, url: url.replace('github.com', 'example.org') },
      { ...message, url: url.replace('https:', 'http:') },
      { ...message, url: 'javascript:alert(1)' },
      { ...message, url: url.replace('github.com', 'user:pass@github.com') },
      { ...message, id: 'different' },
      { ...message, id: '' },
    ]) assert.equal((await send(invalid)).ok, false);
    for (const invalid of [
      { ...sender, id: 'different' }, { ...sender, frameId: 1 }, { ...sender, tab: undefined },
      { ...sender, url: 'https://github.com/example/repo' },
      { ...sender, url: 'https://example.org/notifications' },
    ]) assert.equal((await send(message, invalid)).ok, false);
    assert.equal(created.length, 1);
    assert.equal(listener({ type: 'unrelated' }, sender, () => assert.fail('unrelated response')), undefined);
    api.tabs.create = async () => { throw new Error('Window closed'); };
    assert.equal((await send()).ok, false);
  });
}
