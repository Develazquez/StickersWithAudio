// Componente reutilizable para entradas de tiempo en formato min:seg.déc.
(function initTimeInputsModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};
  window.SCS.ui.components = window.SCS.ui.components || {};

  const TIME_PARTS = ['min', 'sec', 'dec'];

  /**
   * Actualiza los tres campos numéricos (min, seg, déc) sin interrumpir al campo con foco.
   */
  function setTimeInputs(store, prefix, sec) {
    const { splitTimeParts } = window.SCS.utils.formatters;
    const { m, s, d } = splitTimeParts(sec);
    const values = { min: m, sec: s, dec: d };

    for (const part of TIME_PARTS) {
      const el = store.$(`scs-${prefix}-${part}`);
      if (el && store.shadow.activeElement !== el) {
        el.value = String(values[part]);
      }
    }
  }

  /**
   * Habilita o deshabilita el grupo de campos de tiempo de inicio y fin.
   */
  function setTimeInputsDisabled(store, startPrefix, endPrefix, disabled) {
    for (const prefix of [startPrefix, endPrefix]) {
      for (const part of TIME_PARTS) {
        const el = store.$(`scs-${prefix}-${part}`);
        if (el) el.disabled = disabled;
      }
    }
  }

  /**
   * Lee los campos min, seg y déc y devuelve el total en segundos.
   */
  function readTimeInputs(store, prefix) {
    const m = Math.max(0, Math.floor(Number(store.$(`scs-${prefix}-min`).value) || 0));
    const s = Math.max(0, Math.floor(Number(store.$(`scs-${prefix}-sec`).value) || 0));
    const d = Math.max(0, Math.floor(Number(store.$(`scs-${prefix}-dec`).value) || 0));
    return m * 60 + s + d / 10;
  }

  /**
   * Vincula eventos input/change a un par de entradas de tiempo (inicio y fin).
   */
  function bindTimeInputs(store, startPrefix, endPrefix, handlers) {
    for (const prefix of [startPrefix, endPrefix]) {
      const isStart = prefix === startPrefix;
      for (const part of TIME_PARTS) {
        const el = store.$(`scs-${prefix}-${part}`);
        if (!el) continue;

        el.addEventListener('input', function onTimeInput() {
          const val = readTimeInputs(store, prefix);
          if (isStart) {
            handlers.onStartInput(val);
          } else {
            handlers.onEndInput(val);
          }
        });

        el.addEventListener('change', function onTimeChange() {
          handlers.onCommit();
        });
      }
    }
  }

  window.SCS.ui.components.timeInputs = {
    setTimeInputs,
    setTimeInputsDisabled,
    readTimeInputs,
    bindTimeInputs,
  };
})();
