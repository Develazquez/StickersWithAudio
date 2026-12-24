// Componente para compilar, previsualizar, enviar stickers y gestionar historial, paquetes y chats.
(function initStickerPublisherModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};
  window.SCS.ui.components = window.SCS.ui.components || {};

  const SVG_MUTED = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
  const SVG_PLAYING = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;

  /**
   * Crea el controlador de publicación, vista previa móvil, paquetes e historial.
   */
  function createStickerPublisher(store, audioTrimmer) {
    const { escapeHtml, formatWaTime } = window.SCS.utils.formatters;
    const { base64ToBlob, blobToBase64 } = window.SCS.utils.binary;
    const { storageSet } = window.SCS.services.bridgeClient;
    const { dom, state } = store;

    function populateChats() {
      const chats = window.SCSSender?.listChats?.() || [];
      if (!chats.length) {
        dom.chatSelect.innerHTML = '<option value="">Abre WhatsApp Web primero…</option>';
        return;
      }
      dom.chatSelect.innerHTML = chats
        .map(function (c) {
          return `<option value="${escapeHtml(c.id)}">${c.isGroup ? '[Grupo] ' : ''}${escapeHtml(c.name)}</option>`;
        })
        .join('');

      if (state.selectedChatId && chats.some(function (c) { return c.id === state.selectedChatId; })) {
        dom.chatSelect.value = state.selectedChatId;
      } else {
        state.selectedChatId = chats[0].id;
      }
    }

    function renderSavedLists() {
      store.$('scs-pack-list').innerHTML = state.packs
        .map(function (p) { return `<option value="${escapeHtml(p)}"></option>`; })
        .join('');
      store.$('scs-author-list').innerHTML = state.authors
        .map(function (a) { return `<option value="${escapeHtml(a)}"></option>`; })
        .join('');

      store.$('scs-pack-chips').innerHTML = state.packs
        .map(function (p) {
          return `
            <span class="chip" data-kind="pack" data-val="${escapeHtml(p)}">
              <span>${escapeHtml(p)}</span>
              <button type="button" class="chip-del" data-del="pack" data-val="${escapeHtml(p)}">×</button>
            </span>
          `;
        })
        .join('');

      store.$('scs-author-chips').innerHTML = state.authors
        .map(function (a) {
          return `
            <span class="chip" data-kind="author" data-val="${escapeHtml(a)}">
              <span>${escapeHtml(a)}</span>
              <button type="button" class="chip-del" data-del="author" data-val="${escapeHtml(a)}">×</button>
            </span>
          `;
        })
        .join('');
    }

    function savePackAndAuthor(packVal, authorVal) {
      const p = packVal.trim();
      const a = authorVal.trim();
      if (p && !state.packs.includes(p)) state.packs.unshift(p);
      if (a && !state.authors.includes(a)) state.authors.unshift(a);
      state.packs = state.packs.slice(0, 12);
      state.authors = state.authors.slice(0, 12);
      storageSet({ scs_packs: state.packs, scs_authors: state.authors, scs_last_pack: p, scs_last_pub: a });
      renderSavedLists();
    }

    function renderHistory() {
      const panel = store.$('scs-history-panel');
      const strip = store.$('scs-history-strip');
      if (!state.history.length) {
        panel.hidden = true;
        return;
      }
      panel.hidden = false;
      strip.innerHTML = state.history
        .map(function (item) {
          return `
            <div class="history-item">
              <img src="data:image/webp;base64,${item.webpB64}" alt="Sticker" />
              <div class="history-actions">
                <button type="button" class="btn btn-primary" data-hist-send="${item.id}" title="Enviar otra vez">Enviar</button>
                <button type="button" class="btn" data-hist-del="${item.id}" title="Quitar">×</button>
              </div>
            </div>
          `;
        })
        .join('');
    }

    async function addToHistory(built) {
      if (built.webpBlob.size > 400_000 || built.oggBlob.size > 300_000) return;
      try {
        const [webpB64, oggB64] = await Promise.all([blobToBase64(built.webpBlob), blobToBase64(built.oggBlob)]);
        const entry = {
          id: String(Date.now()),
          webpB64,
          oggB64,
          durationSec: built.durationSec,
          isAnimated: built.isAnimated,
          side: built.side,
        };
        state.history = [entry, ...state.history].slice(0, 8);
        await storageSet({ scs_history: state.history });
        renderHistory();
      } catch {}
    }

    function getBuildKey(packName, publisher) {
      return JSON.stringify([
        state.mediaFile?.name, state.mediaFile?.size, state.mediaKind,
        state.bgColor, state.zoom, state.flipH,
        state.removeBg, state.bgTolerance, state.outline, state.hasEraseStrokes,
        state.topText, state.bottomText, state.textColor, state.motion,
        state.cropNorm.x.toFixed(3), state.cropNorm.y.toFixed(3),
        state.videoStart.toFixed(2), state.videoEnd.toFixed(2),
        state.audioBlob?.size, state.trimStart.toFixed(2), state.trimEnd.toFixed(2),
        state.audioFx, state.normalizeAudio, state.volume,
        packName, publisher,
      ]);
    }

    async function buildEncodedSticker() {
      const packName = dom.packInput.value.trim();
      const publisher = dom.authorInput.value.trim();
      savePackAndAuthor(packName, publisher);

      const key = getBuildKey(packName, publisher);
      if (state.cachedBuild && state.cachedBuild.key === key && !state.hasEraseStrokes) {
        return state.cachedBuild;
      }

      dom.progressFill.style.width = '8%';
      store.setStatus('Procesando audio Ogg/Opus...');
      const { oggBlob, soundSha256, durationSec } = await window.SCSCodec.encodeAudioToOggOpus(
        state.audioBlob,
        state.trimStart,
        state.trimEnd,
        { effect: state.audioFx, normalize: state.normalizeAudio, volume: state.volume / 100 }
      );
      dom.progressFill.style.width = '30%';

      store.setStatus('Codificando sticker WebP...');
      const { webpBlob, side, isAnimated } = await window.SCSCodec.encodeVisualToWebp({
        mediaFile: state.mediaFile,
        mediaKind: state.mediaKind,
        cropNorm: state.cropNorm,
        zoom: state.zoom,
        flipH: state.flipH,
        bgColor: state.bgColor,
        removeBg: state.removeBg,
        bgTolerance: state.bgTolerance,
        outline: state.outline,
        eraseMask: state.hasEraseStrokes ? store.eraseCanvas : null,
        topText: state.topText,
        bottomText: state.bottomText,
        textColor: state.textColor,
        motion: state.motion,
        durationSec,
        videoStart: state.videoStart,
        videoEnd: state.videoEnd,
        soundSha256,
        packName,
        publisher,
        onProgress: function (p) {
          dom.progressFill.style.width = `${Math.round(30 + p * 50)}%`;
        },
      });

      const built = { key, webpBlob, oggBlob, durationSec, isAnimated, side };
      state.cachedBuild = built;
      return built;
    }

    function syncPreviewSpeaker() {
      const playing = !dom.previewAudio.paused && !dom.previewAudio.ended;
      dom.previewPill.classList.toggle('playing', playing);
      dom.previewPill.innerHTML = playing ? SVG_PLAYING : SVG_MUTED;
    }

    function resetPreview() {
      dom.previewAudio.pause();
      dom.previewAudio.removeAttribute('src');
      dom.previewAudio.load();
      for (const u of state.previewUrls) URL.revokeObjectURL(u);
      state.previewUrls = [];
      dom.previewCard.classList.remove('visible');
      dom.previewImg.removeAttribute('src');
      dom.previewInfo.textContent = '';
    }

    function bindEvents() {
      dom.chatSelect.addEventListener('change', function () {
        state.selectedChatId = dom.chatSelect.value;
        storageSet({ scs_last_chat: state.selectedChatId });
      });
      store.$('scs-refresh-chats').addEventListener('click', populateChats);

      store.$('scs-add-pack').addEventListener('click', function () {
        const val = dom.packInput.value.trim();
        if (!val) {
          store.setStatus('Escribe un nombre de paquete primero para guardarlo.', true);
          dom.packInput.focus();
          return;
        }
        savePackAndAuthor(val, dom.authorInput.value);
        store.setStatus(`Paquete "${val}" guardado.`);
      });

      store.$('scs-add-author').addEventListener('click', function () {
        const val = dom.authorInput.value.trim();
        if (!val) {
          store.setStatus('Escribe un autor primero para guardarlo.', true);
          dom.authorInput.focus();
          return;
        }
        savePackAndAuthor(dom.packInput.value, val);
        store.setStatus(`Autor "${val}" guardado.`);
      });

      dom.packInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          store.$('scs-add-pack').click();
        }
      });
      dom.authorInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          store.$('scs-add-author').click();
        }
      });

      store.shadow.addEventListener('click', function (e) {
        const delBtn = e.target.closest('.chip-del');
        if (delBtn) {
          const kind = delBtn.dataset.del;
          const val = delBtn.dataset.val;
          if (kind === 'pack') {
            state.packs = state.packs.filter(function (x) { return x !== val; });
          } else {
            state.authors = state.authors.filter(function (x) { return x !== val; });
          }
          storageSet({ scs_packs: state.packs, scs_authors: state.authors });
          renderSavedLists();
          return;
        }
        const chip = e.target.closest('.chip');
        if (chip) {
          if (chip.dataset.kind === 'pack') dom.packInput.value = chip.dataset.val;
          else dom.authorInput.value = chip.dataset.val;
          store.invalidateBuild();
        }
      });

      store.$('scs-history-strip').addEventListener('click', async function (e) {
        const delBtn = e.target.closest('[data-hist-del]');
        if (delBtn) {
          state.history = state.history.filter(function (x) { return x.id !== delBtn.dataset.histDel; });
          await storageSet({ scs_history: state.history });
          renderHistory();
          return;
        }
        const sendBtn = e.target.closest('[data-hist-send]');
        if (!sendBtn) return;

        const item = state.history.find(function (x) { return x.id === sendBtn.dataset.histSend; });
        if (!item) return;

        sendBtn.disabled = true;
        try {
          const webpBlob = base64ToBlob(item.webpB64, 'image/webp');
          const oggBlob = base64ToBlob(item.oggB64, 'audio/ogg; codecs=opus');
          await window.SCSSender.sendSoundSticker({
            webpBlob,
            oggBlob,
            durationSec: item.durationSec,
            isAnimated: item.isAnimated,
            side: item.side,
            destino: state.destino,
            chatId: state.selectedChatId,
            abrirReenviar: state.destino === 'propio',
            onProgress: function (m) { store.setStatus(m); },
          });
          store.setStatus('¡Sticker reenviado desde el historial!');
        } catch (err) {
          store.setStatus(`Error: ${err?.message || err}`, true);
        } finally {
          sendBtn.disabled = false;
        }
      });

      store.shadow.querySelectorAll('.dest-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          store.shadow.querySelectorAll('.dest-btn').forEach(function (x) {
            x.setAttribute('aria-pressed', 'false');
          });
          b.setAttribute('aria-pressed', 'true');
          state.destino = b.dataset.dest;
          dom.groupRow.hidden = state.destino !== 'grupo';
          dom.communityRow.hidden = state.destino !== 'comunidad';
          if (state.destino === 'grupo') populateChats();
        });
      });

      dom.groupLinkInput.addEventListener('input', function () {
        const val = dom.groupLinkInput.value.trim();
        dom.joinGroupLink.href = val || '#';
        dom.joinGroupLink.hidden = !val;
        storageSet({ scs_group_link: val });
      });

      dom.previewAudio.addEventListener('play', syncPreviewSpeaker);
      dom.previewAudio.addEventListener('pause', syncPreviewSpeaker);
      dom.previewAudio.addEventListener('ended', syncPreviewSpeaker);

      store.$('scs-preview-toggle').addEventListener('click', function () {
        if (!dom.previewAudio.src) return;
        if (dom.previewAudio.paused) {
          dom.previewAudio.currentTime = 0;
          dom.previewAudio.play().catch(function () {});
        } else {
          dom.previewAudio.pause();
        }
      });

      dom.btnPreview.addEventListener('click', async function () {
        if (!state.mediaFile || !state.audioBlob) return;
        audioTrimmer.stopWavePlay();
        dom.btnPreview.disabled = true;
        dom.btnSend.disabled = true;
        dom.progressTrack.classList.add('active');

        try {
          const built = await buildEncodedSticker();
          for (const u of state.previewUrls) URL.revokeObjectURL(u);
          const webpUrl = URL.createObjectURL(built.webpBlob);
          const oggUrl = URL.createObjectURL(built.oggBlob);
          state.previewUrls = [webpUrl, oggUrl];

          dom.previewImg.src = webpUrl;
          dom.previewAudio.src = oggUrl;
          dom.previewAudio.pause();
          syncPreviewSpeaker();
          store.$('scs-preview-time').textContent = formatWaTime();
          dom.previewInfo.textContent =
            `${built.side}×${built.side} · ${Math.round(built.webpBlob.size / 1024)} KB WebP · ${Math.round(built.oggBlob.size / 1024)} KB Ogg`;
          dom.previewCard.classList.add('visible');
          dom.progressFill.style.width = '100%';
          store.setStatus('Vista previa lista. Toca el sticker para escuchar el audio.');
        } catch (err) {
          store.setStatus(`Error en vista previa: ${err?.message || err}`, true);
        } finally {
          dom.progressTrack.classList.remove('active');
          dom.btnPreview.disabled = false;
          dom.btnSend.disabled = false;
        }
      });

      dom.btnSend.addEventListener('click', async function () {
        if (!state.mediaFile || !state.audioBlob) return;
        audioTrimmer.stopWavePlay();
        dom.previewAudio.pause();
        dom.btnPreview.disabled = true;
        dom.btnSend.disabled = true;
        dom.progressTrack.classList.add('active');

        try {
          const built = await buildEncodedSticker();
          const shouldForward =
            state.destino === 'propio' || (state.destino === 'comunidad' && dom.communityForwardChk.checked);

          await window.SCSSender.sendSoundSticker({
            webpBlob: built.webpBlob,
            oggBlob: built.oggBlob,
            durationSec: built.durationSec,
            isAnimated: built.isAnimated,
            side: built.side,
            destino: state.destino,
            chatId: state.selectedChatId,
            groupLink: dom.groupLinkInput.value.trim(),
            abrirReenviar: shouldForward,
            onProgress: function (m) { store.setStatus(m); },
          });

          await addToHistory(built);
          dom.progressFill.style.width = '100%';
          store.setStatus(
            `¡Sticker enviado! (${Math.round(built.webpBlob.size / 1024)} KB WebP + ${Math.round(built.oggBlob.size / 1024)} KB Ogg)`
          );
        } catch (err) {
          store.setStatus(`Error: ${err?.message || err}`, true);
        } finally {
          dom.progressTrack.classList.remove('active');
          dom.btnPreview.disabled = false;
          dom.btnSend.disabled = false;
        }
      });
    }

    return {
      populateChats,
      renderSavedLists,
      renderHistory,
      resetPreview,
      bindEvents,
    };
  }

  window.SCS.ui.components.createStickerPublisher = createStickerPublisher;
})();
