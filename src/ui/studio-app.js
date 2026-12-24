// Orquestador principal de la interfaz de usuario del estudio en Shadow DOM.
(function initStudioApp() {
  if (document.getElementById('scs-studio-root')) return;

  const { STUDIO_STYLES } = window.SCS.ui.styles;
  const { buildStudioTemplate } = window.SCS.ui.template;
  const { createStore } = window.SCS.ui;
  const components = window.SCS.ui.components;
  const bridgeClient = window.SCS.services.bridgeClient;

  const host = document.createElement('div');
  host.id = 'scs-studio-root';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = STUDIO_STYLES + buildStudioTemplate();
  document.body.appendChild(host);

  const store = createStore(shadow);
  const { dom, state, trim, lib } = store;

  const audioTrimmer = components.createAudioTrimmer(store);
  const videoTrimmer = components.createVideoTrimmer(store, audioTrimmer);
  const stageEditor = components.createStageEditor(store, audioTrimmer, videoTrimmer);
  const publisher = components.createStickerPublisher(store, audioTrimmer);
  const library = components.createMediaLibrary(store, stageEditor, audioTrimmer);

  function toggleModal(force) {
    state.open = typeof force === 'boolean' ? force : !state.open;
    dom.backdrop.classList.toggle('open', state.open);
    if (state.open) {
      if (!lib.memesLoaded) library.loadMemes();
      if (state.destino === 'grupo') publisher.populateChats();
    } else {
      dom.previewAudio.pause();
    }
  }

  function resetStudio() {
    publisher.resetPreview();
    stageEditor.reset();
    audioTrimmer.reset();
    store.invalidateBuild();
    dom.progressTrack.classList.remove('active');
    dom.progressFill.style.width = '0%';
    store.updateReady();
    store.setStatus('Todo limpio. Elige una imagen/video y un sonido para hacer otro sticker.');
  }

  function setMaxDur(sec) {
    state.maxClip = sec;
    store.$('scs-dur-5').setAttribute('aria-pressed', String(sec === 5));
    store.$('scs-dur-10').setAttribute('aria-pressed', String(sec === 10));
    if (trim.buffer) audioTrimmer.setTrimRange(trim.start, trim.end);
    if (state.mediaKind === 'video' && state.videoDuration > 0) {
      videoTrimmer.setVideoTrimRange(state.videoStart, state.videoEnd);
    }
  }

  function bindGlobalEvents() {
    store.$('scs-launcher').addEventListener('click', function () { toggleModal(true); });
    store.$('scs-reset').addEventListener('click', resetStudio);
    store.$('scs-close').addEventListener('click', function () { toggleModal(false); });
    dom.backdrop.addEventListener('click', function (e) {
      if (e.target === dom.backdrop) toggleModal(false);
    });

    store.$('scs-dur-5').addEventListener('click', function () { setMaxDur(5); });
    store.$('scs-dur-10').addEventListener('click', function () { setMaxDur(10); });

    // Aísla eventos de teclado e input dentro del modal para que WhatsApp Web no capture el foco
    ['keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'compositionstart', 'compositionupdate', 'compositionend', 'focusin'].forEach(function (evName) {
      dom.backdrop.addEventListener(evName, function (e) {
        if (evName === 'keydown' && e.key === 'Escape' && state.open) {
          toggleModal(false);
        }
        e.stopPropagation();
      });
    });

    dom.backdrop.addEventListener('paste', function (e) {
      const target = e.composedPath?.()[0] || e.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        e.stopPropagation();
      }
    });
  }

  function restoreSavedSettings() {
    bridgeClient
      .storageGet({
        scs_giphy: '',
        scs_tenor: '',
        scs_last_pack: '',
        scs_last_pub: '',
        scs_packs: [],
        scs_authors: [],
        scs_last_chat: '',
        scs_group_link: '',
        scs_history: [],
      })
      .then(function (saved) {
        lib.giphyKey = saved.scs_giphy || '';
        lib.tenorKey = saved.scs_tenor || '';
        store.$('scs-giphy-key').value = lib.giphyKey;
        store.$('scs-tenor-key').value = lib.tenorKey;
        dom.packInput.value = saved.scs_last_pack || '';
        dom.authorInput.value = saved.scs_last_pub || '';
        state.packs = Array.isArray(saved.scs_packs) ? saved.scs_packs : [];
        state.authors = Array.isArray(saved.scs_authors) ? saved.scs_authors : [];
        state.selectedChatId = saved.scs_last_chat || '';

        const linkVal =
          saved.scs_group_link && !saved.scs_group_link.includes('ly.4rever.cc/stickergrupo')
            ? saved.scs_group_link
            : '';
        dom.groupLinkInput.value = linkVal;
        dom.joinGroupLink.href = linkVal || '#';
        dom.joinGroupLink.hidden = !linkVal;

        state.history = Array.isArray(saved.scs_history) ? saved.scs_history : [];
        publisher.renderSavedLists();
        publisher.renderHistory();
      });
  }

  bridgeClient.init(function onTogglePanel() {
    toggleModal();
  });

  bindGlobalEvents();
  stageEditor.bindEvents();
  videoTrimmer.bindEvents();
  audioTrimmer.bindEvents(function onBrowseSounds() {
    library.switchTab('sounds');
    store.$('scs-library-section').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  publisher.bindEvents();
  library.bindEvents();
  restoreSavedSettings();
  bridgeClient.notifyUiReady();
})();
