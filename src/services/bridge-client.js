// Servicio de comunicación RPC y almacenamiento con el puente ISOLATED (bridge.js).
(function initBridgeClientModule() {
  window.SCS = window.SCS || {};
  window.SCS.services = window.SCS.services || {};

  let reqSeq = 1;
  const pending = new Map();
  let toggleHandler = null;
  let initialized = false;

  /**
   * Inicializa el listener de respuestas desde bridge.js.
   */
  function init(onTogglePanel) {
    toggleHandler = typeof onTogglePanel === 'function' ? onTogglePanel : null;
    if (initialized) return;
    initialized = true;

    window.addEventListener('message', function onBridgeMessage(ev) {
      if (ev.source !== window) return;
      const d = ev.data;
      if (!d || typeof d !== 'object' || !d.__scs) return;

      if (d.__scs === 'apiRes' || d.__scs === 'storageRes') {
        const p = pending.get(d.reqId);
        if (!p) return;
        pending.delete(d.reqId);
        if (d.__scs === 'apiRes' && !d.ok) {
          p.reject(new Error(d.error || 'Error de red'));
        } else {
          p.resolve(d.data);
        }
      } else if (d.__scs === 'togglePanel' && toggleHandler) {
        toggleHandler();
      }
    });
  }

  /**
   * Envía una petición de API al service worker a través del puente.
   */
  function apiCall(action, params) {
    return new Promise(function (resolve, reject) {
      const reqId = `req-${reqSeq++}`;
      pending.set(reqId, { resolve, reject });
      window.postMessage({ __scs: 'apiReq', reqId, action, params: params || {} }, location.origin);
    });
  }

  /**
   * Lee claves desde chrome.storage.local.
   */
  function storageGet(keys) {
    return new Promise(function (resolve) {
      const reqId = `st-${reqSeq++}`;
      pending.set(reqId, {
        resolve,
        reject: function () { resolve({}); },
      });
      window.postMessage({ __scs: 'storageGet', reqId, keys }, location.origin);
    });
  }

  /**
   * Guarda valores en chrome.storage.local.
   */
  function storageSet(values) {
    return new Promise(function (resolve) {
      const reqId = `st-${reqSeq++}`;
      pending.set(reqId, {
        resolve,
        reject: function () { resolve(false); },
      });
      window.postMessage({ __scs: 'storageSet', reqId, values }, location.origin);
    });
  }

  /**
   * Notifica al service worker que la UI del estudio está lista.
   */
  function notifyUiReady() {
    window.postMessage({ __scs: 'uiReady' }, location.origin);
  }

  window.SCS.services.bridgeClient = {
    init,
    apiCall,
    storageGet,
    storageSet,
    notifyUiReady,
  };
})();
