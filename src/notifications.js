(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const GHWho = globalThis.GHWho;
  if (!GHWho?.i18n || GHWho.notificationsStarted) return;
  GHWho.notificationsStarted = true;
  const { i18n } = GHWho;
  const opened = new Set();
  let controls, button, status, controller, queue, pageKey, queueSelection;
  let busy = false;
  let notice = '', params = {};

  function currentPage() {
    if (location.pathname !== '/notifications') return null;
    const url = new URL(location.href);
    if (!/(^|\s)is:unread(?=\s|$)/i.test(url.searchParams.get('query') || '')) return null;
    url.searchParams.delete('after');
    url.searchParams.delete('before');
    url.searchParams.delete('page');
    url.hash = '';
    return url;
  }

  function selectedRows() {
    return [...document.querySelectorAll('.notifications-list-item')]
      .filter(row => row.querySelector('input[name="notification_ids[]"]:checked'));
  }

  function selectionKey() {
    return selectedRows().map(row => row.dataset.notificationId).sort().join(',');
  }

  function render() {
    if (!controls) return;
    if (!busy && queue && queueSelection !== selectionKey()) {
      queue = null;
      notice = '';
    }
    const selected = selectedRows().length;
    // Use GitHub's filtered total; a visible page can contain only part of the inbox.
    const counts = document.querySelector('.js-notifications-list-paginator-counts')?.textContent || '';
    const total = counts.match(/\bof\s+([\d,]+)\s*$/)?.[1].replaceAll(',', '');
    button.disabled = busy;
    const label = busy ? 'notifications.working' : queue?.length ? 'notifications.retry' :
      selected ? 'notifications.selected' : total ? 'notifications.openCount' : 'notifications.open';
    const text = i18n.t(label, { count: queue?.length || selected || total });
    if (button.textContent !== text) button.textContent = text;
    button.title = i18n.t(selected ? 'notifications.selectedTitle' : 'notifications.title');
    const message = notice ? i18n.t(notice, params) : '';
    if (status.textContent !== message) status.textContent = message;
  }

  function report(key, values = {}) {
    notice = key;
    params = values;
    render();
  }

  function readItems(rows, url) {
    const items = [];
    for (const row of rows) {
      const id = row.dataset.notificationId;
      const href = row.querySelector('.notification-list-item-link')?.getAttribute('href');
      if (!id || !href) throw new Error('Missing notification link');
      const target = new URL(href, url);
      if (target.origin !== 'https://github.com' || target.username || target.password ||
          target.searchParams.get('notification_referrer_id') !== id) throw new Error('Invalid notification link');
      items.push({ id, url: target.href });
    }
    return items;
  }

  function parsePage(doc, url) {
    if (!doc.querySelector('.js-notifications-container') || !doc.querySelector('#notifications-search-input')) {
      throw new Error('Unrecognized notifications page');
    }
    const items = readItems(doc.querySelectorAll('.notifications-list-item.notification-unread'), url);
    const paginator = doc.querySelector('.js-notifications-list-paginator-buttons');
    const next = paginator?.querySelector('[aria-label="Next"]');
    if (doc.querySelector('.notifications-list-item') && !next) throw new Error('Missing pagination');
    if (!next || next.hasAttribute('disabled') || next.getAttribute('aria-disabled') === 'true') return { items };
    const href = next.getAttribute('href');
    if (!href) throw new Error('Missing next page link');
    const nextURL = new URL(href, url);
    if (nextURL.origin !== url.origin || nextURL.pathname !== '/notifications' || nextURL.username || nextURL.password ||
        nextURL.searchParams.get('query') !== url.searchParams.get('query')) throw new Error('Invalid next page');
    return { items, nextURL };
  }

  async function collect(url, signal) {
    const pages = new Set();
    const items = new Map();
    while (url) {
      if (pages.has(url.href)) throw new Error('Repeated page');
      pages.add(url.href);
      report('notifications.collecting', { count: items.size });
      const response = await fetch(url.href, { credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) throw new Error('Could not fetch notifications');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const parsed = parsePage(doc, url);
      for (const item of parsed.items) if (!items.has(item.id)) items.set(item.id, item);
      url = parsed.nextURL;
    }
    return [...items.values()].filter(item => !opened.has(item.url));
  }

  async function openAll() {
    if (busy) return;
    const url = currentPage();
    if (!url) return;
    busy = true;
    controller = new AbortController();
    const { signal } = controller;
    let count = 0, total = 0;
    try {
      if (!queue) {
        queueSelection = selectionKey();
        const selected = selectedRows();
        // Selected rows are a snapshot; all-unread mode collects every page before opening.
        queue = selected.length
          ? [...new Map(readItems(selected, url).map(item => [item.id, item])).values()].filter(item => !opened.has(item.url))
          : await collect(url, signal);
      }
      total = queue.length;
      while (queue.length) {
        if (signal.aborted || currentPage()?.href !== url.href) throw new Error('Page changed');
        report('notifications.opening', { count, total });
        const item = queue[0];
        const response = await api.runtime.sendMessage({ type: 'ghwho:open-notification', ...item });
        if (!response?.ok) throw new Error('Could not open tab');
        opened.add(item.url);
        queue.shift();
        count++;
        if (queue.length) await new Promise(resolve => setTimeout(resolve, 250));
      }
      queue = null;
      report(total ? 'notifications.done' : 'notifications.empty', { count });
    } catch {
      if (!signal.aborted) report(queue ? 'notifications.openFailed' : 'notifications.collectFailed', { count });
    } finally {
      busy = false;
      if (signal.aborted) queue = null;
      render();
      mount();
    }
  }

  function mount() {
    const url = currentPage();
    if (url?.href !== pageKey) {
      controller?.abort();
      pageKey = url?.href;
      notice = '';
      if (!busy) queue = null;
      controls?.remove();
    }
    const toolbar = document.querySelector('.notifications-list .Box-header');
    if (!url || !toolbar) {
      controls?.remove();
      return;
    }
    if (controls?.isConnected) {
      render();
      return;
    }
    controls = document.createElement('div');
    controls.className = 'ghwho-notifications';
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-sm';
    button.addEventListener('click', openAll);
    status = document.createElement('span');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    controls.append(button, status);
    toolbar.classList.add('ghwho-notifications-toolbar');
    toolbar.querySelector('label')?.after(controls);
    render();
  }

  let scheduled = false;
  const observer = new MutationObserver(records => {
    if (scheduled || records.every(record => record.target.closest?.('.ghwho-notifications'))) return;
    scheduled = true;
    setTimeout(() => { scheduled = false; mount(); }, 100);
  });
  i18n.init().then(() => {
    mount();
    observer.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('turbo:before-cache', () => controls?.remove());
    document.addEventListener('change', event => {
      if (event.target.matches('input[name="notification_ids[]"], input[data-check-all]')) {
        if (!busy) notice = '';
        // GitHub updates individual checkboxes after handling Select all.
        queueMicrotask(render);
      }
    });
    window.addEventListener('popstate', mount);
    i18n.onChange(render);
  });
})();
