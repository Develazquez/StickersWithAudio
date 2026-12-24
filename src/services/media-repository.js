// Repositorio de medios externos con caché en memoria.
(function initMediaRepositoryModule() {
  window.SCS = window.SCS || {};
  window.SCS.services = window.SCS.services || {};

  const mediaBlobCache = new Map();
  const thumbUrlCache = new Map();

  /**
   * Descarga un recurso multimedia a través del service worker y lo cachea como Blob.
   */
  async function fetchProxiedBlob(url) {
    if (mediaBlobCache.has(url)) return mediaBlobCache.get(url);
    const { apiCall } = window.SCS.services.bridgeClient;
    const { base64ToBlob } = window.SCS.utils.binary;
    const { b64, mime } = await apiCall('media', { url });
    const blob = base64ToBlob(b64, mime);
    mediaBlobCache.set(url, blob);
    return blob;
  }

  /**
   * Obtiene un ObjectURL cacheado para previsualizar miniaturas o sonidos.
   */
  async function fetchThumbUrl(url) {
    if (thumbUrlCache.has(url)) return thumbUrlCache.get(url);
    const blob = await fetchProxiedBlob(url);
    const objUrl = URL.createObjectURL(blob);
    thumbUrlCache.set(url, objUrl);
    return objUrl;
  }

  window.SCS.services.mediaRepository = {
    fetchProxiedBlob,
    fetchThumbUrl,
  };
})();
