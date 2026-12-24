// Utilidades de conversión binaria entre Base64 y Blob.
(function initBinaryModule() {
  window.SCS = window.SCS || {};
  window.SCS.utils = window.SCS.utils || {};

  /**
   * Convierte una cadena Base64 a un objeto Blob con el MIME indicado.
   */
  function base64ToBlob(b64, mime) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime || 'application/octet-stream' });
  }

  /**
   * Convierte un Blob a su representación en Base64.
   */
  async function blobToBase64(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  window.SCS.utils.binary = {
    base64ToBlob,
    blobToBase64,
  };
})();
