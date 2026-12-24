// Componente para recortar el rango temporal de videos cargados.
(function initVideoTrimmerModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};
  window.SCS.ui.components = window.SCS.ui.components || {};

  /**
   * Crea el controlador de recorte de video.
   */
  function createVideoTrimmer(store, audioTrimmer) {
    const { formatTime } = window.SCS.utils.formatters;
    const timeInputs = window.SCS.ui.components.timeInputs;
    const { dom, state } = store;

    function syncVideoTrimUI() {
      const dur = state.videoDuration || 0;
      dom.vRangeStart.max = dur.toFixed(1);
      dom.vRangeEnd.max = dur.toFixed(1);
      dom.vRangeStart.value = state.videoStart.toFixed(1);
      dom.vRangeEnd.value = state.videoEnd.toFixed(1);

      store.$('scs-vlbl-start').textContent = formatTime(state.videoStart);
      store.$('scs-vlbl-end').textContent = formatTime(state.videoEnd);
      store.$('scs-vtrim-readout').textContent =
        `${formatTime(state.videoStart)} – ${formatTime(state.videoEnd)} (${formatTime(state.videoEnd - state.videoStart)})`;

      timeInputs.setTimeInputs(store, 'vstart', state.videoStart);
      timeInputs.setTimeInputs(store, 'vend', state.videoEnd);
      store.invalidateBuild();
    }

    function setVideoTrimRange(s, e) {
      const dur = state.videoDuration || 0;
      if (dur <= 0) return;

      const ns = Math.max(0, Math.min(s, Math.max(0, dur - 0.2)));
      let ne = Math.max(ns + 0.2, Math.min(e, dur));
      if (ne - ns > state.maxClip) {
        ne = Math.min(dur, ns + state.maxClip);
      }

      state.videoStart = ns;
      state.videoEnd = ne;
      syncVideoTrimUI();
    }

    function loadVideoDuration(durationSec) {
      const vDur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : state.maxClip;
      state.videoDuration = vDur;
      state.videoStart = 0;
      state.videoEnd = Math.min(vDur, state.maxClip);
      dom.videoTrimBox.hidden = false;
      store.$('scs-vdur-hint').textContent = `Total: ${formatTime(vDur)}`;
      syncVideoTrimUI();
    }

    function hide() {
      dom.videoTrimBox.hidden = true;
      state.videoDuration = 0;
      state.videoStart = 0;
      state.videoEnd = 0;
    }

    function seekPreviewToStart() {
      if (dom.stageVideo.readyState >= 2) {
        dom.stageVideo.currentTime = state.videoStart;
      }
    }

    function bindEvents() {
      dom.vRangeStart.addEventListener('input', function onStartRange() {
        setVideoTrimRange(Number(dom.vRangeStart.value), state.videoEnd);
        seekPreviewToStart();
      });

      dom.vRangeEnd.addEventListener('input', function onEndRange() {
        setVideoTrimRange(state.videoStart, Number(dom.vRangeEnd.value));
      });

      timeInputs.bindTimeInputs(store, 'vstart', 'vend', {
        onStartInput: function (s) {
          if (!state.videoDuration) return;
          setVideoTrimRange(s, Math.max(state.videoEnd, s + 0.2));
          seekPreviewToStart();
        },
        onEndInput: function (e) {
          if (!state.videoDuration) return;
          setVideoTrimRange(state.videoStart, e);
        },
        onCommit: function () {
          if (state.videoDuration) syncVideoTrimUI();
        },
      });

      store.$('scs-btn-vsync-audio').addEventListener('click', function onSyncAudio() {
        if (!store.trim.buffer) {
          store.setStatus('Carga un audio primero para sincronizar el rango.', true);
          return;
        }
        audioTrimmer.setTrimRange(state.videoStart, state.videoEnd);
        store.setStatus('Rango de video aplicado al recorte de audio.');
      });
    }

    return {
      syncVideoTrimUI,
      setVideoTrimRange,
      loadVideoDuration,
      hide,
      bindEvents,
    };
  }

  window.SCS.ui.components.createVideoTrimmer = createVideoTrimmer;
})();
