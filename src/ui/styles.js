// Estilos CSS encapsulados para el Shadow DOM del estudio.
(function initStylesModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};

  const STUDIO_STYLES = `
    <style>
      :host {
        --bg: #111b21;
        --surface: #202c33;
        --surface-2: #2a3942;
        --border: #2f3b43;
        --text: #e9edef;
        --muted: #8696a0;
        --wa-green: #00a884;
        --wa-green-hover: #06cf9c;
        --wa-bubble: #005c4b;
        --wa-blue: #53bdeb;
        --amber: #f59e0b;
        --danger: #ef4444;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      }
      * { box-sizing: border-box; }

      .launcher {
        position: fixed; left: 16px; bottom: 18px; z-index: 999990;
        display: inline-flex; align-items: center; gap: 8px;
        height: 40px; padding: 0 14px; border-radius: 999px;
        border: 1px solid rgba(0, 168, 132, 0.55);
        background: #111b21; color: var(--text);
        font-weight: 600; font-size: 13px; cursor: pointer;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
      }
      .launcher svg, .launcher img { width: 22px; height: 22px; display: block; object-fit: contain; }
      .launcher:hover { border-color: var(--wa-green); }

      .backdrop {
        position: fixed; inset: 0; z-index: 999995;
        background: rgba(11, 20, 26, 0.82);
        backdrop-filter: blur(3px);
        display: none; align-items: center; justify-content: center; padding: 12px;
      }
      .backdrop.open { display: flex; }

      .modal {
        width: min(1040px, 100%); max-height: 93vh; overflow-y: auto;
        background: var(--bg); color: var(--text);
        border: 1px solid var(--border); border-radius: 14px; padding: 16px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
      }

      .topbar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 10px; padding-bottom: 12px; border-bottom: 1px solid var(--border); margin-bottom: 14px;
      }
      .brand { display: flex; align-items: center; gap: 10px; }
      .brand-mark { width: 38px; height: 38px; display: grid; place-items: center; flex-shrink: 0; }
      .brand-mark svg, .brand-mark img { width: 38px; height: 38px; display: block; object-fit: contain; }
      .brand h1 { margin: 0; font-size: 16px; font-weight: 700; }
      .brand p { margin: 0; font-size: 12px; color: var(--muted); }
      .topbar-right { display: flex; align-items: center; gap: 8px; }

      .seg-switch {
        display: inline-flex; background: var(--bg); border: 1px solid var(--border);
        border-radius: 9px; padding: 3px; gap: 2px; flex-wrap: wrap;
      }
      .seg-btn {
        min-height: 29px; padding: 0 9px; border: 0; border-radius: 6px;
        background: transparent; color: var(--muted); font-weight: 600; font-size: 11.5px; cursor: pointer;
      }
      .seg-btn[aria-pressed='true'], .seg-btn[aria-selected='true'] { background: var(--surface-2); color: var(--text); }

      .btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        min-height: 34px; padding: 0 11px; border-radius: 8px;
        border: 1px solid var(--border); background: var(--surface-2);
        color: var(--text); font-weight: 600; font-size: 12px; cursor: pointer;
      }
      .btn:hover:not(:disabled) { background: #34444f; }
      .btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .btn-primary { background: var(--wa-green); border-color: var(--wa-green); color: #0b141a; font-weight: 700; }
      .btn-primary:hover:not(:disabled) { background: var(--wa-green-hover); }
      .btn-recording { border-color: var(--danger); color: var(--danger); }
      .btn-active { border-color: var(--wa-green); color: var(--wa-green); background: rgba(0, 168, 132, 0.14); }

      .workspace { display: grid; grid-template-columns: 1fr; gap: 14px; }
      @media (min-width: 820px) { .workspace { grid-template-columns: 345px 1fr; align-items: start; } }

      .panel {
        background: var(--surface); border: 1px solid var(--border);
        border-radius: 12px; padding: 13px; min-width: 0; overflow: hidden;
      }
      .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
      .panel-title { margin: 0; font-size: 13.5px; font-weight: 700; }
      .hint { font-size: 11.5px; color: var(--muted); }

      .stage-wrap {
        position: relative; width: 100%; aspect-ratio: 1 / 1; border-radius: 10px;
        border: 1.5px dashed var(--border); background-color: #0b141a;
        background-image:
          linear-gradient(45deg, #182229 25%, transparent 25%),
          linear-gradient(-45deg, #182229 25%, transparent 25%),
          linear-gradient(45deg, transparent 75%, #182229 75%),
          linear-gradient(-45deg, transparent 75%, #182229 75%);
        background-size: 16px 16px;
        background-position: 0 0, 0 8px, 8px -8px, -8px 0;
        overflow: hidden; display: grid; place-items: center; cursor: pointer; touch-action: none;
      }
      .stage-wrap.has-media { border-style: solid; cursor: grab; }
      .stage-wrap.erasing { cursor: crosshair; }
      .stage-wrap.drag-over { border-color: var(--wa-green); }
      .stage-empty { text-align: center; padding: 16px; color: var(--muted); font-size: 12px; }
      .stage-empty strong { display: block; color: var(--text); font-size: 13px; margin-bottom: 4px; }
      .stage-wrap.has-media .stage-empty { display: none; }
      #scs-stage-canvas { width: 100%; height: 100%; display: none; }
      .stage-wrap.has-media #scs-stage-canvas { display: block; }
      .stage-media { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
      .stage-media[hidden], #scs-stage-canvas[hidden] { display: none !important; }
      .stage-text-overlay {
        position: absolute; inset: 0; pointer-events: none;
        display: flex; flex-direction: column; justify-content: space-between;
        padding: 4% 5%; text-align: center;
      }
      .stage-text-overlay[hidden] { display: none !important; }
      .stage-meme-line {
        font-family: Impact, "Arial Black", sans-serif;
        font-weight: 900; font-size: clamp(18px, 6vw, 30px); line-height: 1.05;
        color: #ffffff; text-transform: uppercase; word-break: break-word;
        -webkit-text-stroke: 2.5px #000000;
        paint-order: stroke fill;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.85);
      }

      .tool-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; margin-top: 9px; }
      .bg-dots { display: inline-flex; align-items: center; gap: 6px; }
      .bg-dot { width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--border); cursor: pointer; padding: 0; }
      .bg-dot[aria-checked='true'] { border-color: var(--wa-green); }
      .bg-dot-trans {
        background-color: #202c33;
        background-image:
          linear-gradient(45deg, #4b5c66 25%, transparent 25%),
          linear-gradient(-45deg, #4b5c66 25%, transparent 25%),
          linear-gradient(45deg, transparent 75%, #4b5c66 75%),
          linear-gradient(-45deg, transparent 75%, #4b5c66 75%);
        background-size: 8px 8px;
        background-position: 0 0, 0 4px, 4px -4px, -4px 0;
      }

      .slider-box {
        display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0;
        padding: 5px 8px; border-radius: 8px; background: var(--bg);
        border: 1px solid var(--border); font-size: 11.5px; color: var(--muted); margin-top: 7px;
      }
      .slider-box input[type='range'] { flex: 1; min-width: 0; width: 100%; margin: 0; accent-color: var(--wa-green); }

      .meme-text-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
      .text-color-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
      .motion-row { display: flex; flex-direction: column; gap: 5px; margin-top: 9px; }
      .motion-row.disabled { opacity: 0.45; pointer-events: none; }

      .deck { display: flex; flex-direction: column; gap: 11px; }
      .audio-actions { display: flex; flex-wrap: wrap; gap: 7px; }

      .wave-box { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 10px; }
      .wave-meta { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 6px; }
      .mono { font-family: ui-monospace, monospace; color: var(--amber); }
      #scs-wave-canvas { width: 100%; height: 68px; display: block; border-radius: 8px; background: #0b141a; cursor: ew-resize; touch-action: none; }
      .trim-sliders { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 7px; }
      .slider-field label { display: flex; justify-content: space-between; font-size: 11.5px; color: var(--muted); }
      .slider-field input[type='range'] { width: 100%; min-width: 0; accent-color: var(--amber); }
      .time-inputs { display: flex; align-items: center; gap: 3px; margin-top: 4px; }
      .time-num {
        width: 44px; min-height: 28px; padding: 2px 4px; text-align: center;
        border-radius: 6px; border: 1px solid var(--border); background: var(--surface);
        color: var(--text); font-family: ui-monospace, monospace; font-size: 12px;
      }
      .time-num.time-dec { width: 36px; }
      .time-num:focus { outline: none; border-color: var(--amber); }
      .time-num:disabled { opacity: 0.45; cursor: not-allowed; }
      .time-sep { font-family: ui-monospace, monospace; font-size: 12px; color: var(--muted); font-weight: 700; }
      .playback-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px; }

      .fx-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }

      .meta-grid { display: grid; grid-template-columns: 1fr; gap: 9px; }
      @media (min-width: 560px) { .meta-grid { grid-template-columns: 1fr 1fr; } }
      .meta-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
      .input-group { display: flex; gap: 6px; min-width: 0; }
      .field-input, .field-select {
        width: 100%; min-width: 0; min-height: 34px; padding: 5px 9px;
        border-radius: 8px; border: 1px solid var(--border);
        background: var(--bg); color: var(--text); font-size: 12px;
      }
      .field-input:focus, .field-select:focus { outline: none; border-color: var(--wa-green); }
      .chip-list { display: flex; flex-wrap: wrap; gap: 5px; }
      .chip {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px;
        border-radius: 999px; background: var(--surface-2); border: 1px solid var(--border);
        font-size: 11px; color: var(--text); cursor: pointer;
      }
      .chip:hover { border-color: var(--wa-green); }
      .chip-del { border: 0; background: transparent; color: var(--muted); cursor: pointer; padding: 0 2px; font-size: 12px; line-height: 1; }
      .chip-del:hover { color: var(--danger); }

      .send-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
      .group-picker { display: flex; gap: 6px; align-items: center; }
      .group-picker[hidden] { display: none; }

      .progress-track { width: 100%; height: 5px; border-radius: 999px; background: var(--surface-2); overflow: hidden; display: none; }
      .progress-track.active { display: block; }
      .progress-fill { height: 100%; width: 0%; background: var(--wa-green); transition: width 0.15s ease; }
      .status-msg { font-size: 12px; color: var(--muted); min-height: 18px; }
      .status-msg.error { color: #fca5a5; }

      .wa-mobile-preview {
        display: none; flex-direction: column; gap: 6px; padding: 12px;
        border-radius: 10px; border: 1px solid var(--border);
        background-color: #0b141a;
        background-image: radial-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px);
        background-size: 18px 18px;
      }
      .wa-mobile-preview.visible { display: flex; }
      .wa-preview-head { display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; color: var(--muted); }
      .wa-sticker-wrap { align-self: flex-end; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
      .wa-sticker-btn {
        position: relative; width: 148px; height: 148px; padding: 0; border: 0;
        background: transparent; cursor: pointer; display: grid; place-items: center;
      }
      .wa-sticker-btn img { width: 100%; height: 100%; object-fit: contain; display: block; }
      .wa-sound-pill {
        position: absolute; top: 6px; left: 6px; width: 28px; height: 28px;
        border-radius: 50%; background: rgba(11, 20, 26, 0.72); color: #ffffff;
        display: grid; place-items: center;
      }
      .wa-sound-pill.playing { background: var(--wa-green); color: #0b141a; }
      .wa-time-pill {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px;
        border-radius: 10px; background: var(--wa-bubble); color: #e9edef; font-size: 11px;
      }
      .wa-time-pill svg { color: var(--wa-blue); }

      .history-panel { margin-top: 12px; }
      .history-strip { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; }
      .history-item {
        flex-shrink: 0; width: 88px; display: flex; flex-direction: column; gap: 4px;
        padding: 5px; border-radius: 8px; border: 1px solid var(--border);
        background: var(--bg); text-align: center;
      }
      .history-item img { width: 100%; aspect-ratio: 1 / 1; object-fit: contain; border-radius: 6px; }
      .history-actions { display: flex; gap: 4px; }
      .history-actions button { flex: 1; min-height: 24px; padding: 0 4px; font-size: 10.5px; }

      .library-panel { margin-top: 12px; }
      .library-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
      .library-toolbar { display: flex; gap: 8px; margin-bottom: 10px; }
      .keys-box { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 10px; margin-bottom: 10px; }
      .keys-grid { display: grid; grid-template-columns: 1fr; gap: 8px; margin-top: 8px; }
      @media (min-width: 640px) { .keys-grid { grid-template-columns: 1fr 1fr auto; } }
      .library-body { max-height: 280px; overflow-y: auto; padding-right: 4px; }
      .library-state { padding: 20px; text-align: center; color: var(--muted); font-size: 13px; }
      .library-state.error { color: #fca5a5; }
      .meme-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; }
      .meme-card {
        display: flex; flex-direction: column; gap: 5px; padding: 5px; border-radius: 8px;
        border: 1px solid var(--border); background: var(--surface-2); cursor: pointer; text-align: left; color: var(--text);
      }
      .meme-card:hover { border-color: var(--wa-green); }
      .meme-card img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: 6px; background: var(--bg); }
      .meme-card span { font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sound-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px; }
      .sound-card { display: flex; align-items: center; gap: 8px; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); }
      .sound-play-btn { width: 32px; height: 32px; border-radius: 50%; border: 1px solid var(--border); background: var(--bg); color: var(--amber); cursor: pointer; flex-shrink: 0; }
      .sound-play-btn[aria-pressed='true'] { border-color: var(--wa-green); color: var(--wa-green); }
      .sound-name { flex: 1; min-width: 0; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .library-more { display: flex; justify-content: center; margin-top: 10px; }

      .modal-footer {
        display: flex; align-items: center; justify-content: flex-end; gap: 6px;
        margin-top: 12px; padding-top: 8px; border-top: 1px solid var(--border);
        font-size: 11.5px; color: var(--muted);
      }
      .modal-footer a { color: var(--wa-green); text-decoration: none; font-weight: 600; }
      .modal-footer a:hover { text-decoration: underline; }
    </style>
  `;

  window.SCS.ui.styles = { STUDIO_STYLES };
})();
