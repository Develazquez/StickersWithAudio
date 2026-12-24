// Utilidades de formato de tiempo, hora y sanitización HTML.
(function initFormattersModule() {
  window.SCS = window.SCS || {};
  window.SCS.utils = window.SCS.utils || {};

  /**
   * Formatea segundos al formato M:SS.D.
   */
  function formatTime(sec) {
    const total = Math.max(0, Number(sec) || 0);
    const m = Math.floor(total / 60);
    const s = total - m * 60;
    const sStr = s < 10 ? '0' + s.toFixed(1) : s.toFixed(1);
    return m + ':' + sStr;
  }

  /**
   * Divide una duración en segundos en minutos, segundos y décimas.
   */
  function splitTimeParts(sec) {
    const tenths = Math.max(0, Math.round((Number(sec) || 0) * 10));
    const m = Math.floor(tenths / 600);
    const rem = tenths % 600;
    return { m, s: Math.floor(rem / 10), d: rem % 10 };
  }

  /**
   * Devuelve la hora actual formateada al estilo de WhatsApp.
   */
  function formatWaTime() {
    return new Date()
      .toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit', hour12: true })
      .toLowerCase();
  }

  /**
   * Escapa caracteres especiales HTML para prevenir XSS en plantillas.
   */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  window.SCS.utils.formatters = {
    formatTime,
    splitTimeParts,
    formatWaTime,
    escapeHtml,
  };
})();
