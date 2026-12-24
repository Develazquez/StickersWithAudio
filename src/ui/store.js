// Estado global compartido (Contexto) y referencias DOM del estudio.
(function initStoreModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};

  /**
   * Crea el store centralizado del estudio a partir del ShadowRoot montado.
   */
  function createStore(shadow) {
    function $(id) {
      return shadow.getElementById(id);
    }

    const eraseCanvas = document.createElement('canvas');
    eraseCanvas.width = 512;
    eraseCanvas.height = 512;
    const eraseCtx = eraseCanvas.getContext('2d');

    const dom = {
      backdrop: $('scs-backdrop'),
      stageWrap: $('scs-stage-wrap'),
      stageCanvas: $('scs-stage-canvas'),
      stageCtx: $('scs-stage-canvas').getContext('2d', { willReadFrequently: true }),
      stageGif: $('scs-stage-gif'),
      stageVideo: $('scs-stage-video'),
      mediaInput: $('scs-media-input'),
      audioInput: $('scs-audio-input'),
      waveCanvas: $('scs-wave-canvas'),
      rangeStart: $('scs-range-start'),
      rangeEnd: $('scs-range-end'),
      videoTrimBox: $('scs-video-trim-box'),
      vRangeStart: $('scs-vrange-start'),
      vRangeEnd: $('scs-vrange-end'),
      btnPlay: $('scs-btn-play'),
      btnRecord: $('scs-btn-record'),
      btnPreview: $('scs-btn-preview'),
      btnSend: $('scs-btn-send'),
      btnRemoveBg: $('scs-btn-remove-bg'),
      btnOutline: $('scs-btn-outline'),
      btnEraser: $('scs-btn-eraser'),
      tolWrap: $('scs-tol-wrap'),
      bgTolInput: $('scs-bg-tol'),
      eraserWrap: $('scs-eraser-wrap'),
      eraserSizeInput: $('scs-eraser-size'),
      zoomInput: $('scs-zoom'),
      btnFlip: $('scs-btn-flip'),
      topTextInput: $('scs-top-text'),
      bottomTextInput: $('scs-bottom-text'),
      btnNormalize: $('scs-btn-normalize'),
      volumeInput: $('scs-volume'),
      volumeVal: $('scs-volume-val'),
      groupRow: $('scs-group-row'),
      communityRow: $('scs-community-row'),
      groupLinkInput: $('scs-group-link'),
      joinGroupLink: $('scs-join-group'),
      communityForwardChk: $('scs-community-forward'),
      chatSelect: $('scs-chat-select'),
      previewCard: $('scs-preview-card'),
      previewImg: $('scs-preview-img'),
      previewAudio: $('scs-preview-audio'),
      previewPill: $('scs-preview-pill'),
      previewInfo: $('scs-preview-info'),
      packInput: $('scs-pack-name'),
      authorInput: $('scs-publisher'),
      progressTrack: $('scs-progress-track'),
      progressFill: $('scs-progress-fill'),
      statusMsg: $('scs-status-msg'),
      libBody: $('scs-lib-body'),
      libSearch: $('scs-lib-search'),
      libReset: $('scs-lib-reset'),
      libKeysBtn: $('scs-lib-keys-btn'),
      libKeysBox: $('scs-keys-box'),
    };

    const state = {
      open: false,
      mediaFile: null,
      mediaKind: null,
      imgEl: null,
      bgColor: '#0d1117',
      zoom: 1,
      flipH: false,
      removeBg: false,
      bgTolerance: 42,
      outline: false,
      eraserMode: false,
      eraserSize: 24,
      hasEraseStrokes: false,
      topText: '',
      bottomText: '',
      textColor: '#ffffff',
      motion: 'none',
      motionRaf: 0,
      cropNorm: { x: 0, y: 0 },
      audioBlob: null,
      audioFx: 'normal',
      normalizeAudio: false,
      volume: 100,
      maxClip: 10,
      trimStart: 0,
      trimEnd: 0,
      videoDuration: 0,
      videoStart: 0,
      videoEnd: 0,
      destino: 'propio',
      selectedChatId: '',
      recorder: null,
      recChunks: [],
      cachedBuild: null,
      previewUrls: [],
      packs: [],
      authors: [],
      history: [],
    };

    const trim = {
      audioCtx: null,
      buffer: null,
      peaks: [],
      duration: 0,
      start: 0,
      end: 0,
      srcNode: null,
      playing: false,
      playT0: 0,
      raf: 0,
    };

    const lib = {
      tab: 'memes',
      memes: [],
      memesVisible: 36,
      memesLoaded: false,
      gifs: [],
      gifQuery: '',
      gifOffset: 0,
      tenorPos: '',
      gifsHasNext: false,
      gifsConfigured: { giphy: false, tenor: false },
      gifsLoaded: false,
      sounds: [],
      soundsPage: 1,
      soundsHasNext: false,
      soundQuery: '',
      loading: false,
      error: '',
      playingUrl: '',
      giphyKey: '',
      tenorKey: '',
    };

    function setStatus(msg, isError) {
      dom.statusMsg.textContent = msg;
      dom.statusMsg.classList.toggle('error', Boolean(isError));
    }

    function invalidateBuild() {
      state.cachedBuild = null;
    }

    function updateReady() {
      const ready = Boolean(state.mediaFile && state.audioBlob && state.trimEnd > state.trimStart);
      dom.btnSend.disabled = !ready;
      dom.btnPreview.disabled = !ready;
      if (ready && !dom.progressTrack.classList.contains('active')) {
        setStatus('Listo: puedes ver la vista previa móvil o enviar el sticker.');
      }
    }

    return {
      shadow,
      $,
      dom,
      state,
      trim,
      lib,
      eraseCanvas,
      eraseCtx,
      setStatus,
      invalidateBuild,
      updateReady,
    };
  }

  window.SCS.ui.createStore = createStore;
})();
