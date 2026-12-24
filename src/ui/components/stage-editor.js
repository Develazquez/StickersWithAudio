// Componente editor visual del lienzo (imagen, GIF, video, recorte, borrador, fondo y texto).
(function initStageEditorModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};
  window.SCS.ui.components = window.SCS.ui.components || {};

  /**
   * Crea el controlador del lienzo visual del sticker.
   */
  function createStageEditor(store, audioTrimmer, videoTrimmer) {
    const { dom, state, eraseCanvas, eraseCtx } = store;

    function renderStage(nowMs) {
      if (!state.imgEl) return;
      store.$('scs-text-overlay').hidden = true;

      const w = 512;
      const h = 512;
      if (state.bgColor === 'transparent' || state.removeBg) {
        dom.stageCtx.clearRect(0, 0, w, h);
      } else {
        dom.stageCtx.fillStyle = state.bgColor;
        dom.stageCtx.fillRect(0, 0, w, h);
      }

      const iw = state.imgEl.naturalWidth || state.imgEl.videoWidth || 512;
      const ih = state.imgEl.naturalHeight || state.imgEl.videoHeight || 512;
      const baseSide = Math.min(iw, ih);
      const cropSide = baseSide / Math.max(1, state.zoom);
      const ox = ((state.cropNorm.x + 1) / 2) * (iw - cropSide);
      const oy = ((state.cropNorm.y + 1) / 2) * (ih - cropSide);
      const t = (nowMs || 0) / 1000;

      dom.stageCtx.save();
      if (state.mediaKind === 'image') {
        if (state.motion === 'zoom') {
          const s = 1 + 0.14 * Math.abs(Math.sin(t * Math.PI));
          dom.stageCtx.translate(w / 2, h / 2);
          dom.stageCtx.scale(s, s);
          dom.stageCtx.translate(-w / 2, -h / 2);
        } else if (state.motion === 'bounce') {
          dom.stageCtx.translate(0, -22 * Math.abs(Math.sin(t * 6)));
        } else if (state.motion === 'shake') {
          dom.stageCtx.translate(16 * Math.sin(t * 28), 16 * Math.cos(t * 33));
        } else if (state.motion === 'spin') {
          dom.stageCtx.translate(w / 2, h / 2);
          dom.stageCtx.rotate(t * Math.PI);
          dom.stageCtx.translate(-w / 2, -h / 2);
        }
      }
      if (state.flipH) {
        dom.stageCtx.translate(w, 0);
        dom.stageCtx.scale(-1, 1);
      }
      if (iw > 0 && ih > 0) {
        dom.stageCtx.drawImage(state.imgEl, ox, oy, cropSide, cropSide, 0, 0, w, h);
      }
      dom.stageCtx.restore();

      if (state.hasEraseStrokes) {
        dom.stageCtx.save();
        dom.stageCtx.globalCompositeOperation = 'destination-out';
        dom.stageCtx.drawImage(eraseCanvas, 0, 0, w, h);
        dom.stageCtx.restore();
      }

      if (state.removeBg && window.SCSCodec?.removeBackgroundFromImageData) {
        const imgData = dom.stageCtx.getImageData(0, 0, w, h);
        window.SCSCodec.removeBackgroundFromImageData(imgData, state.bgTolerance);
        if (state.outline && window.SCSCodec.applyStickerOutline) {
          window.SCSCodec.applyStickerOutline(imgData, 5);
        }
        dom.stageCtx.putImageData(imgData, 0, 0);
      }

      if (window.SCSCodec?.drawMemeText) {
        window.SCSCodec.drawMemeText(dom.stageCtx, w, {
          topText: state.topText,
          bottomText: state.bottomText,
          textColor: state.textColor,
        });
      }
    }

    function syncMotionLoop() {
      if (state.motionRaf) cancelAnimationFrame(state.motionRaf);
      state.motionRaf = 0;

      store.$('scs-motion-row').classList.toggle('disabled', state.mediaKind !== 'image');
      const shouldLoop = Boolean(
        state.imgEl && ((state.mediaKind === 'image' && state.motion !== 'none') || state.mediaKind === 'video' || state.mediaKind === 'gif')
      );

      if (!shouldLoop) {
        renderStage(0);
        return;
      }

      let lastDraw = 0;
      const minInterval = (state.mediaKind === 'video' || state.mediaKind === 'gif') ? 33 : 0;

      function tick(ts) {
        if (state.mediaKind === 'video' && state.videoEnd > state.videoStart && dom.stageVideo.readyState >= 2) {
          if (dom.stageVideo.currentTime < state.videoStart || dom.stageVideo.currentTime >= state.videoEnd) {
            dom.stageVideo.currentTime = state.videoStart;
          }
        }
        if (!minInterval || ts - lastDraw >= minInterval) {
          lastDraw = ts;
          renderStage(ts);
        }
        state.motionRaf = requestAnimationFrame(tick);
      }
      state.motionRaf = requestAnimationFrame(tick);
    }

    async function handleMediaFile(file) {
      if (!file) return;
      const type = (file.type || '').toLowerCase();
      const name = (file.name || '').toLowerCase();
      let kind = 'image';
      if (type === 'image/gif' || name.endsWith('.gif')) kind = 'gif';
      else if (type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(name)) kind = 'video';

      state.mediaFile = file;
      state.mediaKind = kind;
      state.cropNorm = { x: 0, y: 0 };
      eraseCtx.clearRect(0, 0, 512, 512);
      state.hasEraseStrokes = false;
      store.invalidateBuild();

      const hiddenDecoderStyle = 'position:absolute;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1;';
      dom.stageCanvas.hidden = false;

      if (kind === 'video') {
        dom.stageGif.hidden = true;
        dom.stageGif.style.cssText = '';
        dom.stageVideo.hidden = false;
        dom.stageVideo.style.cssText = hiddenDecoderStyle;
        if (dom.stageVideo.src && dom.stageVideo.src.startsWith('blob:')) {
          URL.revokeObjectURL(dom.stageVideo.src);
        }
        dom.stageVideo.muted = true;
        dom.stageVideo.src = URL.createObjectURL(file);
        await new Promise(function (r) {
          dom.stageVideo.onloadeddata = r;
          dom.stageVideo.onerror = r;
        });
        dom.stageVideo.play().catch(function () {});
        state.imgEl = dom.stageVideo;
        videoTrimmer.loadVideoDuration(dom.stageVideo.duration);
        store.$('scs-media-info').textContent = `Video · ${dom.stageVideo.videoWidth}×${dom.stageVideo.videoHeight}`;
        if (!state.audioBlob) {
          await audioTrimmer.handleAudioFile(file, 'Audio del video', { fromVideo: true });
        }
      } else if (kind === 'gif') {
        videoTrimmer.hide();
        dom.stageVideo.hidden = true;
        dom.stageVideo.style.cssText = '';
        dom.stageGif.hidden = false;
        dom.stageGif.style.cssText = hiddenDecoderStyle;
        if (dom.stageGif.src && dom.stageGif.src.startsWith('blob:')) {
          URL.revokeObjectURL(dom.stageGif.src);
        }
        dom.stageGif.src = URL.createObjectURL(file);
        await new Promise(function (r, rej) {
          dom.stageGif.onload = r;
          dom.stageGif.onerror = rej;
        });
        state.imgEl = dom.stageGif;
        store.$('scs-media-info').textContent = `GIF animado · ${dom.stageGif.naturalWidth}×${dom.stageGif.naturalHeight}`;
      } else {
        videoTrimmer.hide();
        dom.stageGif.hidden = true;
        dom.stageGif.style.cssText = '';
        dom.stageVideo.hidden = true;
        dom.stageVideo.style.cssText = '';
        const img = new Image();
        img.src = URL.createObjectURL(file);
        await new Promise(function (r, rej) {
          img.onload = r;
          img.onerror = rej;
        });
        state.imgEl = img;
        store.$('scs-media-info').textContent = `Imagen · ${img.naturalWidth}×${img.naturalHeight}`;
      }

      dom.stageWrap.classList.add('has-media');
      syncMotionLoop();
      store.updateReady();
    }

    function reset() {
      if (state.motionRaf) cancelAnimationFrame(state.motionRaf);
      state.motionRaf = 0;

      dom.stageVideo.pause();
      if (dom.stageVideo.src && dom.stageVideo.src.startsWith('blob:')) {
        URL.revokeObjectURL(dom.stageVideo.src);
      }
      dom.stageVideo.removeAttribute('src');
      dom.stageVideo.load();
      dom.stageVideo.style.cssText = '';
      dom.stageVideo.hidden = true;

      if (dom.stageGif.src && dom.stageGif.src.startsWith('blob:')) {
        URL.revokeObjectURL(dom.stageGif.src);
      }
      dom.stageGif.removeAttribute('src');
      dom.stageGif.style.cssText = '';
      dom.stageGif.hidden = true;

      dom.stageCtx.clearRect(0, 0, 512, 512);
      dom.stageCanvas.hidden = false;
      dom.stageWrap.classList.remove('has-media', 'erasing');
      dom.mediaInput.value = '';
      store.$('scs-media-info').textContent = '512×512';

      state.mediaFile = null;
      state.mediaKind = null;
      state.imgEl = null;
      videoTrimmer.hide();

      state.bgColor = '#0d1117';
      store.shadow.querySelectorAll('.bg-dot[data-bg]').forEach(function (x) {
        x.setAttribute('aria-checked', String(x.dataset.bg === '#0d1117'));
      });
      state.zoom = 1;
      dom.zoomInput.value = '1';
      state.cropNorm = { x: 0, y: 0 };
      state.flipH = false;
      dom.btnFlip.setAttribute('aria-pressed', 'false');
      dom.btnFlip.classList.remove('btn-active');

      state.removeBg = false;
      dom.btnRemoveBg.setAttribute('aria-pressed', 'false');
      dom.btnRemoveBg.classList.remove('btn-active');
      dom.tolWrap.hidden = true;
      dom.btnOutline.hidden = true;
      state.bgTolerance = 42;
      dom.bgTolInput.value = '42';

      state.outline = false;
      dom.btnOutline.setAttribute('aria-pressed', 'false');
      dom.btnOutline.classList.remove('btn-active');

      state.eraserMode = false;
      dom.btnEraser.setAttribute('aria-pressed', 'false');
      dom.btnEraser.classList.remove('btn-active');
      dom.eraserWrap.hidden = true;
      state.eraserSize = 24;
      dom.eraserSizeInput.value = '24';
      eraseCtx.clearRect(0, 0, 512, 512);
      state.hasEraseStrokes = false;

      state.topText = '';
      dom.topTextInput.value = '';
      state.bottomText = '';
      dom.bottomTextInput.value = '';
      state.textColor = '#ffffff';
      store.shadow.querySelectorAll('.txt-color-dot').forEach(function (x) {
        x.setAttribute('aria-checked', String(x.dataset.color === '#ffffff'));
      });

      state.motion = 'none';
      store.shadow.querySelectorAll('.motion-btn').forEach(function (x) {
        x.setAttribute('aria-pressed', String(x.dataset.motion === 'none'));
      });
      syncMotionLoop();
    }

    function bindEvents() {
      dom.stageWrap.addEventListener('click', function () {
        if (!state.mediaFile) dom.mediaInput.click();
      });
      store.$('scs-btn-media').addEventListener('click', function () {
        dom.mediaInput.click();
      });
      dom.mediaInput.addEventListener('change', function (e) {
        handleMediaFile(e.target.files[0]);
      });
      dom.stageWrap.addEventListener('dragover', function (e) {
        e.preventDefault();
        dom.stageWrap.classList.add('drag-over');
      });
      dom.stageWrap.addEventListener('dragleave', function () {
        dom.stageWrap.classList.remove('drag-over');
      });
      dom.stageWrap.addEventListener('drop', function (e) {
        e.preventDefault();
        dom.stageWrap.classList.remove('drag-over');
        if (e.dataTransfer.files[0]) handleMediaFile(e.dataTransfer.files[0]);
      });

      window.addEventListener('paste', function (e) {
        if (!state.open) return;
        const item = [...(e.clipboardData?.items || [])].find(function (i) {
          return i.type.startsWith('image/');
        });
        if (item) handleMediaFile(item.getAsFile());
      });

      const pan = { active: false, x: 0, y: 0, cx: 0, cy: 0 };
      let erasing = false;

      function paintEraseAt(e) {
        const rect = dom.stageWrap.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 512;
        const y = ((e.clientY - rect.top) / rect.height) * 512;
        eraseCtx.fillStyle = '#000';
        eraseCtx.beginPath();
        eraseCtx.arc(x, y, state.eraserSize / 2, 0, Math.PI * 2);
        eraseCtx.fill();
        state.hasEraseStrokes = true;
        store.invalidateBuild();
        renderStage(0);
      }

      dom.stageWrap.addEventListener('pointerdown', function (e) {
        if (!state.mediaFile) return;
        dom.stageWrap.setPointerCapture(e.pointerId);
        if (state.eraserMode) {
          erasing = true;
          paintEraseAt(e);
          return;
        }
        pan.active = true;
        pan.x = e.clientX;
        pan.y = e.clientY;
        pan.cx = state.cropNorm.x;
        pan.cy = state.cropNorm.y;
      });

      dom.stageWrap.addEventListener('pointermove', function (e) {
        if (erasing && state.eraserMode) {
          paintEraseAt(e);
          return;
        }
        if (!pan.active) return;
        state.cropNorm.x = Math.max(-1, Math.min(1, pan.cx - (e.clientX - pan.x) / 140));
        state.cropNorm.y = Math.max(-1, Math.min(1, pan.cy - (e.clientY - pan.y) / 140));
        store.invalidateBuild();
        renderStage(0);
      });

      dom.stageWrap.addEventListener('pointerup', function () {
        pan.active = false;
        erasing = false;
      });

      store.shadow.querySelectorAll('.bg-dot[data-bg]').forEach(function (d) {
        d.addEventListener('click', function () {
          store.shadow.querySelectorAll('.bg-dot[data-bg]').forEach(function (x) {
            x.setAttribute('aria-checked', 'false');
          });
          d.setAttribute('aria-checked', 'true');
          state.bgColor = d.dataset.bg;
          store.invalidateBuild();
          renderStage(0);
        });
      });

      dom.zoomInput.addEventListener('input', function () {
        state.zoom = Number(dom.zoomInput.value) || 1;
        store.invalidateBuild();
        renderStage(0);
      });

      dom.btnFlip.addEventListener('click', function () {
        state.flipH = !state.flipH;
        dom.btnFlip.setAttribute('aria-pressed', String(state.flipH));
        dom.btnFlip.classList.toggle('btn-active', state.flipH);
        store.invalidateBuild();
        renderStage(0);
      });

      dom.btnRemoveBg.addEventListener('click', function () {
        state.removeBg = !state.removeBg;
        dom.btnRemoveBg.setAttribute('aria-pressed', String(state.removeBg));
        dom.btnRemoveBg.classList.toggle('btn-active', state.removeBg);
        dom.tolWrap.hidden = !state.removeBg;
        dom.btnOutline.hidden = !state.removeBg;
        if (state.removeBg) {
          store.shadow.querySelectorAll('.bg-dot[data-bg]').forEach(function (x) {
            x.setAttribute('aria-checked', String(x.dataset.bg === 'transparent'));
          });
          state.bgColor = 'transparent';
        } else {
          state.outline = false;
          dom.btnOutline.setAttribute('aria-pressed', 'false');
          dom.btnOutline.classList.remove('btn-active');
        }
        store.invalidateBuild();
        renderStage(0);
      });

      dom.btnOutline.addEventListener('click', function () {
        state.outline = !state.outline;
        dom.btnOutline.setAttribute('aria-pressed', String(state.outline));
        dom.btnOutline.classList.toggle('btn-active', state.outline);
        store.invalidateBuild();
        renderStage(0);
      });

      dom.bgTolInput.addEventListener('input', function () {
        state.bgTolerance = Number(dom.bgTolInput.value) || 42;
        store.invalidateBuild();
        renderStage(0);
      });

      dom.btnEraser.addEventListener('click', function () {
        state.eraserMode = !state.eraserMode;
        dom.btnEraser.setAttribute('aria-pressed', String(state.eraserMode));
        dom.btnEraser.classList.toggle('btn-active', state.eraserMode);
        dom.stageWrap.classList.toggle('erasing', state.eraserMode);
        dom.eraserWrap.hidden = !state.eraserMode;
      });

      dom.eraserSizeInput.addEventListener('input', function () {
        state.eraserSize = Number(dom.eraserSizeInput.value) || 24;
      });

      store.$('scs-eraser-clear').addEventListener('click', function () {
        eraseCtx.clearRect(0, 0, 512, 512);
        state.hasEraseStrokes = false;
        store.invalidateBuild();
        renderStage(0);
      });

      dom.topTextInput.addEventListener('input', function () {
        state.topText = dom.topTextInput.value;
        store.invalidateBuild();
        renderStage(0);
      });
      dom.bottomTextInput.addEventListener('input', function () {
        state.bottomText = dom.bottomTextInput.value;
        store.invalidateBuild();
        renderStage(0);
      });

      store.shadow.querySelectorAll('.txt-color-dot').forEach(function (d) {
        d.addEventListener('click', function () {
          store.shadow.querySelectorAll('.txt-color-dot').forEach(function (x) {
            x.setAttribute('aria-checked', 'false');
          });
          d.setAttribute('aria-checked', 'true');
          state.textColor = d.dataset.color;
          store.invalidateBuild();
          renderStage(0);
        });
      });

      store.shadow.querySelectorAll('.motion-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          store.shadow.querySelectorAll('.motion-btn').forEach(function (x) {
            x.setAttribute('aria-pressed', 'false');
          });
          b.setAttribute('aria-pressed', 'true');
          state.motion = b.dataset.motion;
          store.invalidateBuild();
          syncMotionLoop();
        });
      });
    }

    return {
      renderStage,
      syncMotionLoop,
      handleMediaFile,
      reset,
      bindEvents,
    };
  }

  window.SCS.ui.components.createStageEditor = createStageEditor;
})();
