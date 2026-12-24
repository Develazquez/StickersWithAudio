// Componente para carga, grabación, forma de onda, recorte, FX y volumen de audio.
(function initAudioTrimmerModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};
  window.SCS.ui.components = window.SCS.ui.components || {};

  /**
   * Crea el controlador de edición y recorte de audio.
   */
  function createAudioTrimmer(store) {
    const { formatTime } = window.SCS.utils.formatters;
    const timeInputs = window.SCS.ui.components.timeInputs;
    const { dom, state, trim } = store;

    function drawWave() {
      const dpr = window.devicePixelRatio || 1;
      const r = dom.waveCanvas.getBoundingClientRect();
      const w = Math.max(200, Math.round((r.width || 300) * dpr));
      const h = Math.max(64, Math.round((r.height || 68) * dpr));

      if (dom.waveCanvas.width !== w || dom.waveCanvas.height !== h) {
        dom.waveCanvas.width = w;
        dom.waveCanvas.height = h;
      }

      const ctx = dom.waveCanvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      if (!trim.buffer || !trim.peaks.length) {
        ctx.fillStyle = '#2f3b43';
        ctx.fillRect(0, h / 2 - 1, w, 2);
        return;
      }

      const sx = (trim.start / trim.duration) * w;
      const ex = (trim.end / trim.duration) * w;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.fillRect(sx, 0, Math.max(2, ex - sx), h);

      const bw = w / trim.peaks.length;
      for (let i = 0; i < trim.peaks.length; i++) {
        const x = i * bw;
        const bh = Math.max(0.08, trim.peaks[i]) * (h * 0.78);
        ctx.fillStyle = x + bw >= sx && x <= ex ? '#f59e0b' : '#4b5c66';
        ctx.fillRect(x + 1, (h - bh) / 2, Math.max(1, bw - 2), bh);
      }

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(sx, 0, 2 * dpr, h);
      ctx.fillRect(Math.max(0, ex - 2 * dpr), 0, 2 * dpr, h);

      if (trim.playing && trim.end > trim.start) {
        const pos = trim.start + ((trim.audioCtx.currentTime - trim.playT0) % (trim.end - trim.start));
        ctx.fillStyle = '#00a884';
        ctx.fillRect((pos / trim.duration) * w, 0, 2 * dpr, h);
      }
    }

    function syncTrimUI() {
      state.trimStart = trim.start;
      state.trimEnd = trim.end;
      dom.rangeStart.max = trim.duration.toFixed(1);
      dom.rangeEnd.max = trim.duration.toFixed(1);
      dom.rangeStart.value = trim.start.toFixed(1);
      dom.rangeEnd.value = trim.end.toFixed(1);

      store.$('scs-lbl-start').textContent = formatTime(trim.start);
      store.$('scs-lbl-end').textContent = formatTime(trim.end);
      store.$('scs-trim-readout').textContent =
        `${formatTime(trim.start)} – ${formatTime(trim.end)} (${formatTime(trim.end - trim.start)})`;

      timeInputs.setTimeInputs(store, 'start', trim.start);
      timeInputs.setTimeInputs(store, 'end', trim.end);
      store.invalidateBuild();
      drawWave();
      store.updateReady();
    }

    function setTrimRange(s, e) {
      if (!trim.buffer) return;
      const ns = Math.max(0, Math.min(s, trim.duration - 0.2));
      let ne = Math.max(ns + 0.2, Math.min(e, trim.duration));
      if (ne - ns > state.maxClip) {
        ne = Math.min(trim.duration, ns + state.maxClip);
      }
      trim.start = ns;
      trim.end = ne;
      syncTrimUI();
    }

    function stopWavePlay() {
      if (trim.srcNode) {
        try {
          trim.srcNode.stop();
          trim.srcNode.disconnect();
        } catch {}
        trim.srcNode = null;
      }
      trim.playing = false;
      if (trim.raf) cancelAnimationFrame(trim.raf);
      trim.raf = 0;
      dom.btnPlay.textContent = 'Escuchar recorte';
      drawWave();
    }

    async function extractAudioFromVideo(file) {
      const vid = document.createElement('video');
      vid.preload = 'auto';
      vid.playsInline = true;
      const url = URL.createObjectURL(file);
      let srcNode = null;

      try {
        vid.src = url;
        await new Promise(function (res, rej) {
          vid.onloadeddata = res;
          vid.onerror = function () { rej(new Error('video')); };
          setTimeout(function () { rej(new Error('timeout')); }, 8000);
        });

        const cap = vid.captureStream ? vid.captureStream() : (vid.mozCaptureStream ? vid.mozCaptureStream() : null);
        if (!cap || !cap.getAudioTracks().length) return null;

        if (!trim.audioCtx) trim.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (trim.audioCtx.state === 'suspended') await trim.audioCtx.resume();

        srcNode = trim.audioCtx.createMediaElementSource(vid);
        const dest = trim.audioCtx.createMediaStreamDestination();
        srcNode.connect(dest);

        const chunks = [];
        const rec = new MediaRecorder(dest.stream);
        rec.ondataavailable = function (ev) { if (ev.data.size) chunks.push(ev.data); };
        const maxMs = Math.min(Math.max(1000, (vid.duration || 10) * 1000), (state.maxClip + 0.5) * 1000);
        const done = new Promise(function (res) { rec.onstop = res; });

        store.setStatus('Extrayendo audio del video...');
        rec.start();
        vid.currentTime = 0;
        await vid.play().catch(function () {});
        await new Promise(function (res) {
          const timer = setTimeout(res, maxMs);
          vid.onended = function () { clearTimeout(timer); res(); };
        });

        if (rec.state !== 'inactive') rec.stop();
        vid.pause();
        await done;
        if (!chunks.length) return null;
        return new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      } finally {
        try { if (srcNode) srcNode.disconnect(); } catch {}
        vid.pause();
        vid.removeAttribute('src');
        URL.revokeObjectURL(url);
      }
    }

    async function handleAudioFile(blob, label, opts) {
      const options = opts || {};
      try {
        store.setStatus('Decodificando audio...');
        stopWavePlay();
        if (!trim.audioCtx) trim.audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        let activeBlob = blob;
        try {
          trim.buffer = await trim.audioCtx.decodeAudioData(await activeBlob.arrayBuffer());
        } catch (decodeErr) {
          if (!options.fromVideo) throw decodeErr;
          const extracted = await extractAudioFromVideo(blob);
          if (!extracted) {
            store.setStatus('Video cargado (sin pista de audio). Elige o graba un sonido.');
            return;
          }
          activeBlob = extracted;
          trim.buffer = await trim.audioCtx.decodeAudioData(await activeBlob.arrayBuffer());
        }

        trim.duration = trim.buffer.duration;
        trim.start = 0;
        trim.end = Math.min(trim.duration, state.maxClip);

        const ch = trim.buffer.getChannelData(0);
        const bars = 100;
        const step = Math.max(1, Math.floor(ch.length / bars));
        trim.peaks = [];
        for (let i = 0; i < bars; i++) {
          let max = 0;
          const off = i * step;
          for (let j = 0; j < step && off + j < ch.length; j++) {
            max = Math.max(max, Math.abs(ch[off + j]));
          }
          trim.peaks.push(max);
        }

        state.audioBlob = activeBlob;
        store.$('scs-audio-name').textContent = label || blob.name || 'Audio cargado';
        dom.rangeStart.disabled = false;
        dom.rangeEnd.disabled = false;
        timeInputs.setTimeInputsDisabled(store, 'start', 'end', false);
        dom.btnPlay.disabled = false;
        syncTrimUI();
      } catch {
        store.setStatus('No se pudo leer este audio. Prueba con MP3, WAV u OGG.', true);
      }
    }

    function reset() {
      stopWavePlay();
      if (state.recorder && state.recorder.state === 'recording') {
        try {
          state.recorder.onstop = null;
          state.recorder.stop();
        } catch {}
        state.recorder = null;
        dom.btnRecord.classList.remove('btn-recording');
        dom.btnRecord.textContent = 'Grabar voz';
      }

      state.audioBlob = null;
      dom.audioInput.value = '';
      store.$('scs-audio-name').textContent = 'Sin audio seleccionado';

      trim.buffer = null;
      trim.peaks = [];
      trim.duration = 0;
      trim.start = 0;
      trim.end = 0;
      state.trimStart = 0;
      state.trimEnd = 0;

      dom.rangeStart.disabled = true;
      dom.rangeEnd.disabled = true;
      dom.btnPlay.disabled = true;
      dom.rangeStart.max = '10';
      dom.rangeStart.value = '0';
      dom.rangeEnd.max = '10';
      dom.rangeEnd.value = '5';
      store.$('scs-lbl-start').textContent = '0:00.0';
      store.$('scs-lbl-end').textContent = '0:00.0';
      store.$('scs-trim-readout').textContent = '0:00.0 – 0:00.0 (0:00.0)';
      timeInputs.setTimeInputs(store, 'start', 0);
      timeInputs.setTimeInputs(store, 'end', 0);
      timeInputs.setTimeInputsDisabled(store, 'start', 'end', true);
      drawWave();

      state.audioFx = 'normal';
      store.shadow.querySelectorAll('.fx-btn').forEach(function (x) {
        x.setAttribute('aria-pressed', String(x.dataset.fx === 'normal'));
      });
      state.normalizeAudio = false;
      dom.btnNormalize.setAttribute('aria-pressed', 'false');
      dom.btnNormalize.classList.remove('btn-active');
      state.volume = 100;
      dom.volumeInput.value = '100';
      dom.volumeVal.textContent = '100%';
    }

    function bindEvents(onBrowseSounds) {
      store.$('scs-btn-audio').addEventListener('click', function () {
        dom.audioInput.click();
      });

      dom.audioInput.addEventListener('change', function (e) {
        const f = e.target.files[0];
        if (!f) return;
        const isVid = (f.type || '').startsWith('video/') || /\.(mp4|webm|mov)$/i.test(f.name || '');
        handleAudioFile(f, f.name, { fromVideo: isVid });
      });

      store.$('scs-btn-browse-audio').addEventListener('click', function () {
        if (typeof onBrowseSounds === 'function') onBrowseSounds();
      });

      dom.btnRecord.addEventListener('click', async function onRecordClick() {
        if (state.recorder && state.recorder.state === 'recording') {
          state.recorder.stop();
          dom.btnRecord.classList.remove('btn-recording');
          dom.btnRecord.textContent = 'Grabar voz';
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          state.recChunks = [];
          const rec = new MediaRecorder(stream);
          rec.ondataavailable = function (ev) { if (ev.data.size) state.recChunks.push(ev.data); };
          rec.onstop = async function () {
            stream.getTracks().forEach(function (t) { t.stop(); });
            await handleAudioFile(new Blob(state.recChunks, { type: rec.mimeType || 'audio/webm' }), 'Nota de voz');
          };
          rec.start();
          state.recorder = rec;
          dom.btnRecord.classList.add('btn-recording');
          dom.btnRecord.textContent = 'Detener grabación';
          store.setStatus('Grabando micrófono...');
        } catch {
          store.setStatus('Permiso de micrófono denegado.', true);
        }
      });

      dom.rangeStart.addEventListener('input', function () {
        setTrimRange(Number(dom.rangeStart.value), trim.end);
      });
      dom.rangeEnd.addEventListener('input', function () {
        setTrimRange(trim.start, Number(dom.rangeEnd.value));
      });

      timeInputs.bindTimeInputs(store, 'start', 'end', {
        onStartInput: function (s) {
          if (!trim.buffer) return;
          setTrimRange(s, Math.max(trim.end, s + 0.2));
        },
        onEndInput: function (e) {
          if (!trim.buffer) return;
          setTrimRange(trim.start, e);
        },
        onCommit: function () {
          if (trim.buffer) syncTrimUI();
        },
      });

      let waveDrag = false;
      function moveWave(e) {
        if (!trim.buffer) return;
        const r = dom.waveCanvas.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        const span = Math.max(0.4, trim.end - trim.start);
        const ns = ratio * trim.duration;
        setTrimRange(ns, ns + span);
      }

      dom.waveCanvas.addEventListener('pointerdown', function (e) {
        waveDrag = true;
        dom.waveCanvas.setPointerCapture(e.pointerId);
        moveWave(e);
      });
      dom.waveCanvas.addEventListener('pointermove', function (e) {
        if (waveDrag) moveWave(e);
      });
      dom.waveCanvas.addEventListener('pointerup', function () {
        waveDrag = false;
      });

      dom.btnPlay.addEventListener('click', async function onPlayTrim() {
        if (!trim.buffer) return;
        if (trim.playing) return stopWavePlay();
        if (trim.audioCtx.state === 'suspended') await trim.audioCtx.resume();

        const { pcm, sampleRate } = await window.SCSCodec.renderAudioSegment(trim.buffer, trim.start, trim.end, {
          effect: state.audioFx,
          normalize: state.normalizeAudio,
          volume: state.volume / 100,
        });

        const outBuf = trim.audioCtx.createBuffer(1, pcm.length, sampleRate);
        outBuf.copyToChannel(pcm, 0);
        const src = trim.audioCtx.createBufferSource();
        src.buffer = outBuf;
        src.loop = true;
        src.connect(trim.audioCtx.destination);
        src.start(0);

        trim.srcNode = src;
        trim.playing = true;
        trim.playT0 = trim.audioCtx.currentTime;
        dom.btnPlay.textContent = 'Detener';

        function tick() {
          if (trim.playing) {
            drawWave();
            trim.raf = requestAnimationFrame(tick);
          }
        }
        trim.raf = requestAnimationFrame(tick);
      });

      store.shadow.querySelectorAll('.fx-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          store.shadow.querySelectorAll('.fx-btn').forEach(function (x) {
            x.setAttribute('aria-pressed', 'false');
          });
          b.setAttribute('aria-pressed', 'true');
          state.audioFx = b.dataset.fx;
          store.invalidateBuild();
          stopWavePlay();
        });
      });

      dom.btnNormalize.addEventListener('click', function () {
        state.normalizeAudio = !state.normalizeAudio;
        dom.btnNormalize.setAttribute('aria-pressed', String(state.normalizeAudio));
        dom.btnNormalize.classList.toggle('btn-active', state.normalizeAudio);
        store.invalidateBuild();
        stopWavePlay();
      });

      dom.volumeInput.addEventListener('input', function () {
        state.volume = Math.max(0, Math.min(300, Number(dom.volumeInput.value) || 0));
        dom.volumeVal.textContent = `${state.volume}%`;
        store.invalidateBuild();
        stopWavePlay();
      });

      store.$('scs-volume-reset').addEventListener('click', function () {
        state.volume = 100;
        dom.volumeInput.value = '100';
        dom.volumeVal.textContent = '100%';
        store.invalidateBuild();
        stopWavePlay();
      });
    }

    return {
      drawWave,
      syncTrimUI,
      setTrimRange,
      stopWavePlay,
      handleAudioFile,
      reset,
      bindEvents,
    };
  }

  window.SCS.ui.components.createAudioTrimmer = createAudioTrimmer;
})();
