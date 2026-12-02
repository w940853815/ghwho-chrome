/* Content scripts delegate tab creation to the extension; no tabs permission is needed. */
(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  api.runtime.onMessage.addListener((message, sender, respond) => {
    if (message?.type !== 'ghwho:open-notification') return;
    try {
      const source = new URL(sender.url);
      const target = new URL(message.url);
      if (sender.id !== api.runtime.id || !Number.isInteger(sender.tab?.id) || sender.frameId !== 0 ||
          source.origin !== 'https://github.com' || source.pathname !== '/notifications' ||
          target.origin !== source.origin || target.username || target.password ||
          !message.id || target.searchParams.get('notification_referrer_id') !== message.id) {
        throw new Error('Invalid notification');
      }
      api.tabs.create({ url: target.href, active: false, windowId: sender.tab.windowId, openerTabId: sender.tab.id })
        .then(() => respond({ ok: true }), () => respond({ ok: false }));
    } catch {
      respond({ ok: false });
    }
    return true;
  });
})();
