// Componente de biblioteca integrada (Memes, GIFs animados y Audios virales).
(function initMediaLibraryModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};
  window.SCS.ui.components = window.SCS.ui.components || {};

  /**
   * Crea el controlador de la biblioteca de memes, GIFs y audios.
   */
  function createMediaLibrary(store, stageEditor, audioTrimmer) {
    const { escapeHtml } = window.SCS.utils.formatters;
    const { apiCall, storageSet } = window.SCS.services.bridgeClient;
    const { fetchProxiedBlob, fetchThumbUrl } = window.SCS.services.mediaRepository;
    const { dom, lib } = store;

    const libPreviewAudio = new Audio();
    libPreviewAudio.addEventListener('ended', function () {
      lib.playingUrl = '';
      updateSoundBtns();
    });

    function stopPreview() {
      libPreviewAudio.pause();
      libPreviewAudio.currentTime = 0;
      lib.playingUrl = '';
      updateSoundBtns();
    }

    function updateSoundBtns() {
      dom.libBody.querySelectorAll('.sound-play-btn').forEach(function (b) {
        const act = b.dataset.url === lib.playingUrl;
        b.setAttribute('aria-pressed', String(act));
        b.textContent = act ? '⏹' : '▶';
      });
    }

    async function hydrateVisibleThumbs() {
      const imgs = [...dom.libBody.querySelectorAll('img[data-src]')];
      const concurrency = 6;
      let idx = 0;

      async function worker() {
        while (idx < imgs.length) {
          const img = imgs[idx++];
          const remote = img.dataset.src;
          if (!remote) continue;
          try {
            const objUrl = await fetchThumbUrl(remote);
            if (img.isConnected) img.src = objUrl;
          } catch {}
        }
      }

      await Promise.all(Array.from({ length: Math.min(concurrency, imgs.length) }, worker));
    }

    async function loadMemes() {
      if (lib.memesLoaded) return renderLib();
      lib.loading = true;
      lib.error = '';
      renderLib();
      try {
        const data = await apiCall('memes');
        lib.memes = data.memes || [];
        lib.memesLoaded = true;
      } catch (e) {
        lib.error = e.message;
      } finally {
        lib.loading = false;
        renderLib();
      }
    }

    async function loadGifs(opts) {
      const { query = '', offset = 0, tenorPos = '', append = false } = opts || {};
      lib.loading = true;
      lib.error = '';
      if (!append) renderLib();
      try {
        const data = await apiCall('gifs', {
          q: query.trim(),
          offset,
          tenorPos,
          giphyKey: lib.giphyKey,
          tenorKey: lib.tenorKey,
        });
        lib.gifsConfigured = data.configured || { giphy: false, tenor: false };
        lib.gifs = append ? [...lib.gifs, ...(data.gifs || [])] : (data.gifs || []);
        lib.gifOffset = data.nextOffset || 0;
        lib.tenorPos = data.tenorPos || '';
        lib.gifsHasNext = Boolean(data.hasNext);
        lib.gifQuery = query.trim();
        lib.gifsLoaded = true;
      } catch (e) {
        lib.error = e.message;
      } finally {
        lib.loading = false;
        renderLib();
      }
    }

    async function loadSounds(opts) {
      const { query = '', page = 1, append = false } = opts || {};
      lib.loading = true;
      lib.error = '';
      if (!append) renderLib();
      try {
        const data = await apiCall('sounds', { q: query.trim(), page });
        lib.sounds = append ? [...lib.sounds, ...(data.sounds || [])] : (data.sounds || []);
        lib.soundsPage = page;
        lib.soundsHasNext = Boolean(data.hasNext);
        lib.soundQuery = query.trim();
      } catch (e) {
        lib.error = e.message;
      } finally {
        lib.loading = false;
        renderLib();
      }
    }

    function renderLib() {
      const isInitialLoading =
        lib.loading &&
        ((lib.tab === 'memes' && !lib.memes.length) ||
          (lib.tab === 'gifs' && !lib.gifs.length) ||
          (lib.tab === 'sounds' && !lib.sounds.length));

      if (isInitialLoading) {
        dom.libBody.innerHTML = `<div class="library-state">Cargando...</div>`;
        return;
      }
      if (lib.error) {
        dom.libBody.innerHTML = `<div class="library-state error">${escapeHtml(lib.error)}</div>`;
        return;
      }

      if (lib.tab === 'memes') {
        const q = dom.libSearch.value.trim().toLowerCase();
        const matching = q
          ? lib.memes.filter(function (m) { return (m.name || '').toLowerCase().includes(q); })
          : lib.memes;
        const visible = matching.slice(0, lib.memesVisible);

        if (!visible.length) {
          dom.libBody.innerHTML = `<div class="library-state">Sin resultados.</div>`;
          return;
        }
        dom.libBody.innerHTML = `
          <div class="meme-grid">
            ${visible
              .map(function (m) {
                return `
                  <button type="button" class="meme-card" data-url="${escapeHtml(m.url)}" data-name="${escapeHtml(m.name)}" data-kind="image">
                    <img data-src="${escapeHtml(m.url)}" alt="${escapeHtml(m.name)}" />
                    <span>${escapeHtml(m.name)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
          ${visible.length < matching.length ? `<div class="library-more"><button type="button" class="btn" id="scs-memes-more">Cargar más (${visible.length} de ${matching.length})</button></div>` : ''}
        `;
        dom.libBody.querySelector('#scs-memes-more')?.addEventListener('click', function () {
          lib.memesVisible += 36;
          renderLib();
        });
        hydrateVisibleThumbs();
        return;
      }

      if (lib.tab === 'gifs') {
        if (!lib.gifsConfigured.giphy && !lib.gifsConfigured.tenor) {
          dom.libKeysBox.hidden = false;
          dom.libBody.innerHTML = `<div class="library-state">Configura arriba tu API key gratuita de GIPHY o Tenor para buscar GIFs sin límite.</div>`;
          return;
        }
        if (!lib.gifs.length) {
          dom.libBody.innerHTML = `<div class="library-state">No se encontraron GIFs.</div>`;
          return;
        }
        dom.libBody.innerHTML = `
          <div class="meme-grid">
            ${lib.gifs
              .map(function (g) {
                return `
                  <button type="button" class="meme-card" data-url="${escapeHtml(g.gifUrl)}" data-name="${escapeHtml(g.title)}" data-kind="gif">
                    <img data-src="${escapeHtml(g.previewUrl)}" alt="${escapeHtml(g.title)}" />
                    <span>${escapeHtml(g.title)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
          ${lib.gifsHasNext ? `<div class="library-more"><button type="button" class="btn" id="scs-gifs-more">Cargar más GIFs</button></div>` : ''}
        `;
        dom.libBody.querySelector('#scs-gifs-more')?.addEventListener('click', function () {
          loadGifs({ query: lib.gifQuery, offset: lib.gifOffset, tenorPos: lib.tenorPos, append: true });
        });
        hydrateVisibleThumbs();
        return;
      }

      if (!lib.sounds.length) {
        dom.libBody.innerHTML = `<div class="library-state">No se encontraron audios.</div>`;
        return;
      }
      dom.libBody.innerHTML = `
        <div class="sound-list">
          ${lib.sounds
            .map(function (s) {
              return `
                <div class="sound-card">
                  <button type="button" class="sound-play-btn" data-url="${escapeHtml(s.sound)}" aria-pressed="${lib.playingUrl === s.sound ? 'true' : 'false'}">${lib.playingUrl === s.sound ? '⏹' : '▶'}</button>
                  <span class="sound-name" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</span>
                  <button type="button" class="btn sound-use-btn" data-url="${escapeHtml(s.sound)}" data-name="${escapeHtml(s.name)}">Usar</button>
                </div>
              `;
            })
            .join('')}
        </div>
        ${lib.soundsHasNext ? `<div class="library-more"><button type="button" class="btn" id="scs-sounds-more">Cargar más audios</button></div>` : ''}
      `;
      dom.libBody.querySelector('#scs-sounds-more')?.addEventListener('click', function () {
        loadSounds({ query: lib.soundQuery, page: lib.soundsPage + 1, append: true });
      });
    }

    function switchTab(next) {
      if (lib.tab === next) return;
      lib.tab = next;
      lib.error = '';
      store.$('scs-tab-memes').setAttribute('aria-selected', String(next === 'memes'));
      store.$('scs-tab-gifs').setAttribute('aria-selected', String(next === 'gifs'));
      store.$('scs-tab-sounds').setAttribute('aria-selected', String(next === 'sounds'));
      dom.libKeysBtn.hidden = next !== 'gifs';
      if (next !== 'gifs') dom.libKeysBox.hidden = true;

      if (next === 'memes') {
        dom.libSearch.placeholder = 'Buscar entre ~288 plantillas de memes...';
        dom.libSearch.value = '';
        dom.libReset.hidden = true;
        loadMemes();
      } else if (next === 'gifs') {
        dom.libSearch.placeholder = 'Buscar GIF animado (GIPHY / Tenor)...';
        dom.libSearch.value = lib.gifQuery;
        dom.libReset.hidden = !lib.gifQuery;
        if (!lib.gifsLoaded) loadGifs({ query: lib.gifQuery });
        else renderLib();
      } else {
        dom.libSearch.placeholder = 'Buscar audio viral (ej. bruh, risa, vine)...';
        dom.libSearch.value = lib.soundQuery;
        dom.libReset.hidden = !lib.soundQuery;
        if (!lib.sounds.length) loadSounds({ page: 1 });
        else renderLib();
      }
    }

    function bindEvents() {
      store.$('scs-tab-memes').addEventListener('click', function () { switchTab('memes'); });
      store.$('scs-tab-gifs').addEventListener('click', function () { switchTab('gifs'); });
      store.$('scs-tab-sounds').addEventListener('click', function () { switchTab('sounds'); });
      dom.libKeysBtn.addEventListener('click', function () {
        dom.libKeysBox.hidden = !dom.libKeysBox.hidden;
      });

      store.$('scs-save-keys').addEventListener('click', async function () {
        lib.giphyKey = store.$('scs-giphy-key').value.trim();
        lib.tenorKey = store.$('scs-tenor-key').value.trim();
        await storageSet({ scs_giphy: lib.giphyKey, scs_tenor: lib.tenorKey });
        dom.libKeysBox.hidden = true;
        loadGifs({ query: dom.libSearch.value.trim() });
      });

      let timer = 0;
      dom.libSearch.addEventListener('input', function () {
        const q = dom.libSearch.value.trim();
        if (lib.tab === 'memes') {
          lib.memesVisible = 36;
          return renderLib();
        }
        dom.libReset.hidden = !q;
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (lib.tab === 'gifs') loadGifs({ query: q });
          else loadSounds({ query: q, page: 1 });
        }, 380);
      });

      dom.libReset.addEventListener('click', function () {
        dom.libSearch.value = '';
        dom.libReset.hidden = true;
        if (lib.tab === 'gifs') loadGifs({ query: '' });
        else loadSounds({ query: '', page: 1 });
      });

      dom.libBody.addEventListener('click', async function (e) {
        const card = e.target.closest('.meme-card');
        if (card) {
          const url = card.dataset.url;
          const name = card.dataset.name || 'meme';
          const isGif = card.dataset.kind === 'gif';
          store.setStatus(`Descargando "${name}"...`);
          try {
            const blob = await fetchProxiedBlob(url);
            const ext = isGif || blob.type.includes('gif') ? 'gif' : blob.type.includes('png') ? 'png' : 'jpg';
            const file = new File([blob], `${name.replace(/[^\w-]+/g, '_')}.${ext}`, {
              type: blob.type || (isGif ? 'image/gif' : 'image/jpeg'),
            });
            await stageEditor.handleMediaFile(file);
            store.setStatus(`Cargado: ${name}`);
          } catch (err) {
            store.setStatus(`Error cargando recurso: ${err.message}`, true);
          }
          return;
        }

        const playBtn = e.target.closest('.sound-play-btn');
        if (playBtn) {
          const url = playBtn.dataset.url;
          if (lib.playingUrl === url) return stopPreview();
          stopPreview();
          lib.playingUrl = url;
          updateSoundBtns();
          try {
            const objUrl = await fetchThumbUrl(url);
            libPreviewAudio.src = objUrl;
            await libPreviewAudio.play();
          } catch {
            lib.playingUrl = '';
            updateSoundBtns();
          }
          return;
        }

        const useBtn = e.target.closest('.sound-use-btn');
        if (useBtn) {
          const url = useBtn.dataset.url;
          const name = useBtn.dataset.name || 'Audio viral';
          stopPreview();
          useBtn.disabled = true;
          store.setStatus(`Descargando audio "${name}"...`);
          try {
            const blob = await fetchProxiedBlob(url);
            await audioTrimmer.handleAudioFile(blob, name);
          } catch (err) {
            store.setStatus(`Error cargando audio: ${err.message}`, true);
          } finally {
            useBtn.disabled = false;
          }
        }
      });
    }

    return {
      loadMemes,
      switchTab,
      bindEvents,
    };
  }

  window.SCS.ui.components.createMediaLibrary = createMediaLibrary;
})();
