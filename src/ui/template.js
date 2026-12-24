// Plantilla HTML estructural del estudio en Shadow DOM.
(function initTemplateModule() {
  window.SCS = window.SCS || {};
  window.SCS.ui = window.SCS.ui || {};

  /**
   * Construye el HTML del botón lanzador y el modal del estudio.
   */
  const BRAND_ICON_DATA_URI = "data:image/png;base64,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";

  function buildStudioTemplate() {
    return `
      <button type="button" class="launcher" id="scs-launcher" title="Abrir Sticker con Audio">
        <img src="${BRAND_ICON_DATA_URI}" width="22" height="22" alt="" />
        <span>Sticker con Audio</span>
      </button>

      <div class="backdrop" id="scs-backdrop">
        <div class="modal" role="dialog" aria-modal="true" aria-label="Sticker con Audio">
          <header class="topbar">
            <div class="brand">
              <div class="brand-mark">
                <img src="${BRAND_ICON_DATA_URI}" width="38" height="38" alt="" />
              </div>
              <div>
                <h1>Sticker con Audio</h1>
                <p>Crea stickers con sonido directo en WhatsApp Web</p>
              </div>
            </div>
            <div class="topbar-right">
              <div class="seg-switch" role="group" aria-label="Duración máxima">
                <button type="button" class="seg-btn" id="scs-dur-5" aria-pressed="false">5s</button>
                <button type="button" class="seg-btn" id="scs-dur-10" aria-pressed="true">10s</button>
              </div>
              <button type="button" class="btn" id="scs-reset" title="Limpiar todo para hacer otro sticker">Hacer otro</button>
              <button type="button" class="btn" id="scs-close">Cerrar</button>
            </div>
          </header>

          <section class="workspace">
            <div class="panel">
              <div class="panel-head">
                <h2 class="panel-title">Imagen, GIF o video</h2>
                <span class="hint" id="scs-media-info">512×512</span>
              </div>

              <div class="stage-wrap" id="scs-stage-wrap" tabindex="0">
                <div class="stage-empty">
                  <strong>Elige de tu galería o pega (Ctrl+V)</strong>
                  <span>PNG, JPG, WebP, GIF animado o video</span>
                </div>
                <canvas id="scs-stage-canvas" width="512" height="512"></canvas>
                <img id="scs-stage-gif" class="stage-media" alt="GIF" hidden />
                <video id="scs-stage-video" class="stage-media" muted loop playsinline autoplay hidden></video>
                <div class="stage-text-overlay" id="scs-text-overlay" hidden>
                  <span class="stage-meme-line" id="scs-overlay-top"></span>
                  <span class="stage-meme-line" id="scs-overlay-bottom"></span>
                </div>
              </div>

              <input type="file" id="scs-media-input" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime" hidden />

              <div class="tool-row">
                <div class="bg-dots">
                  <span class="hint">Fondo:</span>
                  <button type="button" class="bg-dot" data-bg="#0d1117" style="background:#0d1117" aria-checked="true" title="Oscuro"></button>
                  <button type="button" class="bg-dot" data-bg="#ffffff" style="background:#ffffff" aria-checked="false" title="Blanco"></button>
                  <button type="button" class="bg-dot" data-bg="#25d366" style="background:#25d366" aria-checked="false" title="Verde"></button>
                  <button type="button" class="bg-dot bg-dot-trans" data-bg="transparent" aria-checked="false" title="Transparente"></button>
                </div>
                <button type="button" class="btn" id="scs-btn-media">Galería</button>
              </div>

              <div class="slider-box">
                <span>Zoom</span>
                <input type="range" id="scs-zoom" min="1" max="2.5" step="0.05" value="1" />
                <button type="button" class="btn" id="scs-btn-flip" aria-pressed="false" style="min-height:26px;padding:0 8px;font-size:11px;">Espejo</button>
              </div>

              <div class="tool-row">
                <button type="button" class="btn" id="scs-btn-remove-bg" aria-pressed="false">Quitar fondo</button>
                <button type="button" class="btn" id="scs-btn-outline" aria-pressed="false" hidden>Borde blanco</button>
                <button type="button" class="btn" id="scs-btn-eraser" aria-pressed="false">Borrador</button>
              </div>

              <div class="slider-box" id="scs-tol-wrap" hidden>
                <span>Sensibilidad</span>
                <input type="range" id="scs-bg-tol" min="12" max="110" step="2" value="42" />
              </div>

              <div class="slider-box" id="scs-eraser-wrap" hidden>
                <span>Pincel</span>
                <input type="range" id="scs-eraser-size" min="8" max="64" step="2" value="24" />
                <button type="button" class="btn" id="scs-eraser-clear" style="min-height:26px;padding:0 8px;font-size:11px;">Limpiar</button>
              </div>

              <div class="meme-text-grid">
                <input type="text" id="scs-top-text" class="field-input" placeholder="Texto arriba (opcional)" />
                <input type="text" id="scs-bottom-text" class="field-input" placeholder="Texto abajo (opcional)" />
              </div>

              <div class="text-color-row">
                <span class="hint">Color de texto:</span>
                <div class="bg-dots">
                  <button type="button" class="bg-dot txt-color-dot" data-color="#ffffff" style="background:#ffffff" aria-checked="true" title="Blanco"></button>
                  <button type="button" class="bg-dot txt-color-dot" data-color="#facc15" style="background:#facc15" aria-checked="false" title="Amarillo"></button>
                  <button type="button" class="bg-dot txt-color-dot" data-color="#ef4444" style="background:#ef4444" aria-checked="false" title="Rojo"></button>
                </div>
              </div>

              <div class="motion-row" id="scs-motion-row">
                <span class="hint">Movimiento (imágenes):</span>
                <div class="seg-switch">
                  <button type="button" class="seg-btn motion-btn" data-motion="none" aria-pressed="true">Quieto</button>
                  <button type="button" class="seg-btn motion-btn" data-motion="zoom" aria-pressed="false">Zoom</button>
                  <button type="button" class="seg-btn motion-btn" data-motion="bounce" aria-pressed="false">Rebote</button>
                  <button type="button" class="seg-btn motion-btn" data-motion="shake" aria-pressed="false">Temblor</button>
                  <button type="button" class="seg-btn motion-btn" data-motion="spin" aria-pressed="false">Giro</button>
                </div>
              </div>

              <div class="wave-box" id="scs-video-trim-box" hidden style="margin-top:9px;">
                <div class="wave-meta">
                  <span>Recorte de video</span>
                  <span class="mono" id="scs-vtrim-readout">0:00.0 – 0:00.0 (0:00.0)</span>
                </div>
                <div class="trim-sliders" style="margin-top:4px;">
                  <div class="slider-field">
                    <label><span>Inicio</span><span id="scs-vlbl-start">0:00.0</span></label>
                    <input type="range" id="scs-vrange-start" min="0" max="10" step="0.1" value="0" />
                    <div class="time-inputs" aria-label="Inicio del video en minutos, segundos y décimas">
                      <input type="number" id="scs-vstart-min" class="time-num" min="0" step="1" value="0" title="Minutos de inicio" />
                      <span class="time-sep">:</span>
                      <input type="number" id="scs-vstart-sec" class="time-num" min="0" max="59" step="1" value="0" title="Segundos de inicio" />
                      <span class="time-sep">.</span>
                      <input type="number" id="scs-vstart-dec" class="time-num time-dec" min="0" max="9" step="1" value="0" title="Décimas de inicio" />
                    </div>
                  </div>
                  <div class="slider-field">
                    <label><span>Fin</span><span id="scs-vlbl-end">0:00.0</span></label>
                    <input type="range" id="scs-vrange-end" min="0.2" max="10" step="0.1" value="5" />
                    <div class="time-inputs" aria-label="Fin del video en minutos, segundos y décimas">
                      <input type="number" id="scs-vend-min" class="time-num" min="0" step="1" value="0" title="Minutos de fin" />
                      <span class="time-sep">:</span>
                      <input type="number" id="scs-vend-sec" class="time-num" min="0" max="59" step="1" value="0" title="Segundos de fin" />
                      <span class="time-sep">.</span>
                      <input type="number" id="scs-vend-dec" class="time-num time-dec" min="0" max="9" step="1" value="0" title="Décimas de fin" />
                    </div>
                  </div>
                </div>
                <div class="playback-row">
                  <button type="button" class="btn" id="scs-btn-vsync-audio" title="Copiar este mismo rango al recorte de audio" style="min-height:26px;padding:0 8px;font-size:11px;">Usar rango en audio</button>
                  <span class="hint" id="scs-vdur-hint"></span>
                </div>
              </div>
            </div>

            <div class="panel deck">
              <div>
                <div class="panel-head">
                  <h2 class="panel-title">Sonido del sticker</h2>
                  <span class="hint" id="scs-audio-name">Sin audio seleccionado</span>
                </div>
                <div class="audio-actions">
                  <button type="button" class="btn" id="scs-btn-audio">Elegir de galería</button>
                  <button type="button" class="btn" id="scs-btn-record">Grabar voz</button>
                  <button type="button" class="btn" id="scs-btn-browse-audio">Audios virales</button>
                  <input type="file" id="scs-audio-input" accept="audio/*,video/*" hidden />
                </div>
              </div>

              <div class="wave-box">
                <div class="wave-meta">
                  <span>Recorte de audio</span>
                  <span class="mono" id="scs-trim-readout">0:00.0 – 0:00.0 (0:00.0)</span>
                </div>
                <canvas id="scs-wave-canvas"></canvas>
                <div class="trim-sliders">
                  <div class="slider-field">
                    <label><span>Inicio</span><span id="scs-lbl-start">0:00.0</span></label>
                    <input type="range" id="scs-range-start" min="0" max="10" step="0.1" value="0" disabled />
                    <div class="time-inputs" aria-label="Inicio en minutos, segundos y décimas">
                      <input type="number" id="scs-start-min" class="time-num" min="0" step="1" value="0" title="Minutos de inicio" disabled />
                      <span class="time-sep">:</span>
                      <input type="number" id="scs-start-sec" class="time-num" min="0" max="59" step="1" value="0" title="Segundos de inicio" disabled />
                      <span class="time-sep">.</span>
                      <input type="number" id="scs-start-dec" class="time-num time-dec" min="0" max="9" step="1" value="0" title="Décimas de segundo de inicio" disabled />
                    </div>
                  </div>
                  <div class="slider-field">
                    <label><span>Fin</span><span id="scs-lbl-end">0:00.0</span></label>
                    <input type="range" id="scs-range-end" min="0.2" max="10" step="0.1" value="5" disabled />
                    <div class="time-inputs" aria-label="Fin en minutos, segundos y décimas">
                      <input type="number" id="scs-end-min" class="time-num" min="0" step="1" value="0" title="Minutos de fin" disabled />
                      <span class="time-sep">:</span>
                      <input type="number" id="scs-end-sec" class="time-num" min="0" max="59" step="1" value="0" title="Segundos de fin" disabled />
                      <span class="time-sep">.</span>
                      <input type="number" id="scs-end-dec" class="time-num time-dec" min="0" max="9" step="1" value="0" title="Décimas de segundo de fin" disabled />
                    </div>
                  </div>
                </div>
                <div class="playback-row">
                  <button type="button" class="btn" id="scs-btn-play" disabled>Escuchar recorte</button>
                  <span class="hint">Arrastra la onda o escribe min:seg.déc</span>
                </div>
              </div>

              <div class="fx-row">
                <div class="seg-switch" role="group" aria-label="Efecto de voz">
                  <button type="button" class="seg-btn fx-btn" data-fx="normal" aria-pressed="true">Normal</button>
                  <button type="button" class="seg-btn fx-btn" data-fx="chipmunk" aria-pressed="false">Ardilla</button>
                  <button type="button" class="seg-btn fx-btn" data-fx="deep" aria-pressed="false">Grave</button>
                  <button type="button" class="seg-btn fx-btn" data-fx="echo" aria-pressed="false">Eco</button>
                </div>
                <button type="button" class="btn" id="scs-btn-normalize" aria-pressed="false" title="Normalizar pico de volumen automáticamente">Normalizar</button>
              </div>

              <div class="slider-box" style="margin-top:0;">
                <span>Volumen</span>
                <input type="range" id="scs-volume" min="0" max="300" step="5" value="100" />
                <span class="mono" id="scs-volume-val" style="min-width:42px;text-align:right;">100%</span>
                <button type="button" class="btn" id="scs-volume-reset" title="Restablecer volumen al 100%" style="min-height:26px;padding:0 8px;font-size:11px;">100%</button>
              </div>

              <div class="meta-grid">
                <div class="meta-field">
                  <div class="input-group">
                    <input type="text" id="scs-pack-name" list="scs-pack-list" class="field-input" placeholder="Nombre del paquete (opcional)" />
                    <button type="button" class="btn" id="scs-add-pack" title="Guardar en lista de paquetes">+</button>
                  </div>
                  <datalist id="scs-pack-list"></datalist>
                  <div class="chip-list" id="scs-pack-chips"></div>
                </div>
                <div class="meta-field">
                  <div class="input-group">
                    <input type="text" id="scs-publisher" list="scs-author-list" class="field-input" placeholder="Autor (opcional)" />
                    <button type="button" class="btn" id="scs-add-author" title="Guardar en lista de autores">+</button>
                  </div>
                  <datalist id="scs-author-list"></datalist>
                  <div class="chip-list" id="scs-author-chips"></div>
                </div>
              </div>

              <div class="send-row">
                <div class="seg-switch" role="group" aria-label="Destino del sticker">
                  <button type="button" class="seg-btn dest-btn" data-dest="propio" aria-pressed="true">Mi chat + Reenviar</button>
                  <button type="button" class="seg-btn dest-btn" data-dest="comunidad" aria-pressed="false">Comunidad</button>
                  <button type="button" class="seg-btn dest-btn" data-dest="abierto" aria-pressed="false">Chat abierto</button>
                  <button type="button" class="seg-btn dest-btn" data-dest="grupo" aria-pressed="false">Grupo / Chat</button>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn" id="scs-btn-preview" disabled>Vista previa móvil</button>
                  <button type="button" class="btn btn-primary" id="scs-btn-send" disabled>Enviar sticker</button>
                </div>
              </div>

              <div class="group-picker" id="scs-group-row" hidden>
                <select id="scs-chat-select" class="field-select" aria-label="Elegir grupo o chat"></select>
                <button type="button" class="btn" id="scs-refresh-chats" title="Actualizar lista de grupos y chats">↻</button>
              </div>

              <div class="group-picker" id="scs-community-row" hidden style="flex-wrap:wrap;">
                <input type="url" id="scs-group-link" class="field-input" style="flex:1;min-width:180px;" placeholder="https://chat.whatsapp.com/..." />
                <a class="btn" id="scs-join-group" href="#" target="_blank" rel="noopener" style="text-decoration:none;" hidden>Unirme al grupo</a>
                <label style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--muted);cursor:pointer;">
                  <input type="checkbox" id="scs-community-forward" checked style="accent-color:var(--wa-green);" />
                  Abrir Reenviar
                </label>
              </div>

              <div class="wa-mobile-preview" id="scs-preview-card">
                <div class="wa-preview-head">
                  <span>Así se verá en el chat (toca el sticker para oír)</span>
                  <span id="scs-preview-info"></span>
                </div>
                <div class="wa-sticker-wrap">
                  <button type="button" class="wa-sticker-btn" id="scs-preview-toggle" title="Tocar para reproducir o silenciar">
                    <img id="scs-preview-img" alt="Sticker" />
                    <span class="wa-sound-pill" id="scs-preview-pill"></span>
                  </button>
                  <div class="wa-time-pill">
                    <span id="scs-preview-time"></span>
                    <svg width="15" height="10" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M1 5.5l3 3L10.5 2"/><path d="M6.5 8.5L13 2"/>
                    </svg>
                  </div>
                </div>
                <audio id="scs-preview-audio" loop hidden></audio>
              </div>

              <div class="progress-track" id="scs-progress-track">
                <div class="progress-fill" id="scs-progress-fill"></div>
              </div>
              <div class="status-msg" id="scs-status-msg">Elige una imagen/GIF y un sonido para empezar.</div>
            </div>
          </section>

          <section class="panel history-panel" id="scs-history-panel" hidden>
            <div class="panel-head" style="margin-bottom:8px;">
              <h2 class="panel-title">Enviados recientes (reenvío en 1 clic)</h2>
              <span class="hint">Se guardan tus últimos stickers creados</span>
            </div>
            <div class="history-strip" id="scs-history-strip"></div>
          </section>

          <section class="panel library-panel" id="scs-library-section">
            <div class="library-head">
              <div>
                <h2 class="panel-title">Explorar memes, GIFs y audios</h2>
                <p class="hint" style="margin:2px 0 0;">Haz clic en cualquiera para cargarlo al instante.</p>
              </div>
              <div class="seg-switch" role="tablist">
                <button type="button" class="seg-btn" id="scs-tab-memes" role="tab" aria-selected="true">Memes</button>
                <button type="button" class="seg-btn" id="scs-tab-gifs" role="tab" aria-selected="false">GIFs animados</button>
                <button type="button" class="seg-btn" id="scs-tab-sounds" role="tab" aria-selected="false">Audios virales</button>
              </div>
            </div>

            <div class="library-toolbar">
              <input type="search" id="scs-lib-search" class="field-input" placeholder="Buscar entre ~288 plantillas de memes..." style="flex:1;" />
              <button type="button" class="btn" id="scs-lib-reset" hidden>Populares</button>
              <button type="button" class="btn" id="scs-lib-keys-btn" hidden>Claves GIF</button>
            </div>

            <div id="scs-keys-box" class="keys-box" hidden>
              <div class="hint">
                Pega tu API key gratuita de <a href="https://developers.giphy.com/dashboard/" target="_blank" rel="noopener" style="color:var(--wa-green);">GIPHY</a> o
                <a href="https://developers.google.com/tenor/guides/quickstart" target="_blank" rel="noopener" style="color:var(--wa-green);">Tenor</a>:
              </div>
              <div class="keys-grid">
                <input type="text" id="scs-giphy-key" class="field-input" placeholder="GIPHY API Key (opcional)" />
                <input type="text" id="scs-tenor-key" class="field-input" placeholder="Tenor API Key (opcional)" />
                <button type="button" class="btn btn-primary" id="scs-save-keys">Guardar</button>
              </div>
            </div>

            <div id="scs-lib-body" class="library-body"></div>
          </section>

          <footer class="modal-footer">
            <span>by <strong>KRONOS</strong></span>
            <span>·</span>
            <a href="https://sticker.4rever.cc/" target="_blank" rel="noopener">sticker.4rever.cc</a>
          </footer>
        </div>
      </div>
    `;
  }

  window.SCS.ui.template = { buildStudioTemplate };
})();
