// Isolated-world bridge between WhatsApp Web MAIN world and the extension service worker / storage.
(() => {
  window.addEventListener('message', (ev) => {
    if (ev.source !== window) return;
    const d = ev.data;
    if (!d || typeof d !== 'object' || !d.__scs) return;

    if (d.__scs === 'uiReady') {
      chrome.runtime.sendMessage({ scs: 'pageReady' }).catch(() => {});
      return;
    }

    if (d.__scs === 'apiReq') {
      chrome.runtime.sendMessage({ scs: 'api', action: d.action, params: d.params }, (res) => {
        const err = chrome.runtime.lastError?.message;
        window.postMessage(
          {
            __scs: 'apiRes',
            reqId: d.reqId,
            ok: !err && Boolean(res?.ok),
            data: res?.data,
            error: err || res?.error || 'Error de comunicación',
          },
          location.origin
        );
      });
      return;
    }

    if (d.__scs === 'storageGet') {
      chrome.storage.local.get(d.keys || {}, (res) => {
        window.postMessage({ __scs: 'storageRes', reqId: d.reqId, data: res || {} }, location.origin);
      });
      return;
    }

    if (d.__scs === 'storageSet') {
      chrome.storage.local.set(d.values || {}, () => {
        window.postMessage({ __scs: 'storageRes', reqId: d.reqId, ok: true }, location.origin);
      });
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.scs === 'togglePanel') {
      window.postMessage({ __scs: 'togglePanel' }, location.origin);
    }
  });
})();
