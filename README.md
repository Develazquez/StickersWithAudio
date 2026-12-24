# Sticker con Audio

Extensión para navegadores basados en Chromium (Manifest V3) que permite **crear y enviar stickers con sonido directamente en WhatsApp Web**, combinando imágenes, GIFs animados o videos con audio codificado de forma nativa en el navegador (WebP + Ogg/Opus).

---

## ¿En qué consiste el proyecto?

La extensión inyecta un estudio de creación dentro de **WhatsApp Web** (`https://web.whatsapp.com/`) usando un Shadow DOM aislado para no interferir con la interfaz del chat.

Todo el procesamiento multimedia ocurre **localmente en tu navegador** mediante APIs nativas (`OffscreenCanvas`, `OfflineAudioContext`, `WebCodecs AudioEncoder` y `ImageDecoder`), sin servidores propios de codificación ni telemetría.

### Arquitectura del proyecto

```text
sticker-con-audio/
├── manifest.json                      # Configuración Manifest V3 y permisos
├── background.js                      # Service worker (proxy CORS para APIs de memes/GIFs/audios)
├── icons/                             # Íconos de la extensión
└── src/
    ├── bridge.js                      # Puente ISOLATED ↔ MAIN world y chrome.storage.local
    ├── codec.js                       # Codificador nativo WebP (estático/animado) y Ogg/Opus
    ├── wa-sender.js                   # Integración con módulos internos de WhatsApp Web
    ├── utils/
    │   ├── binary.js                  # Conversión Base64 ↔ Blob
    │   └── formatters.js              # Formato de tiempo (M:SS.D), hora y sanitización HTML
    ├── services/
    │   ├── bridge-client.js           # Cliente RPC hacia bridge.js
    │   └── media-repository.js        # Descarga y caché en memoria de recursos multimedia
    └── ui/
        ├── styles.js                  # Estilos CSS encapsulados
        ├── template.js                # Estructura HTML del estudio
        ├── store.js                   # Estado global compartido del estudio
        ├── studio-app.js              # Orquestador principal
        └── components/
            ├── time-inputs.js         # Entradas reutilizables min:seg.déc
            ├── stage-editor.js        # Lienzo visual, recorte, borrador, fondo y texto
            ├── video-trimmer.js       # Recorte de video y sincronización con audio
            ├── audio-trimmer.js       # Onda, recorte, grabación, efectos y volumen
            ├── sticker-publisher.js   # Vista previa móvil, envío, paquetes e historial
            └── media-library.js       # Biblioteca integrada de memes, GIFs y audios
```

---

## Cómo instalar la extensión

Como la extensión se encuentra en formato de código fuente (sin empaquetar), puedes instalarla en **Google Chrome**, **Microsoft Edge**, **Brave** u otro navegador basado en Chromium siguiendo estos pasos:

1. Descarga o clona esta carpeta en tu computadora (`sticker-con-audio`).
2. Abre tu navegador y entra a la página de extensiones:
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
   - Brave: `brave://extensions/`
3. Activa el **Modo de desarrollador** (interruptor en la esquina superior derecha).
4. Haz clic en **Cargar descomprimida** (*Load unpacked*).
5. Selecciona la carpeta raíz del proyecto (`sticker-con-audio`, donde está `manifest.json`).
6. Abre [WhatsApp Web](https://web.whatsapp.com/) e inicia sesión. Verás el botón flotante **Sticker con Audio** en la esquina inferior izquierda (o puedes hacer clic en el ícono de la extensión en la barra del navegador).

---

## Características (Features)

### Editor visual (Imagen, GIF y Video)
- **Múltiples formatos de entrada**: soporta `PNG`, `JPG`, `WebP`, `GIF` animado y videos (`MP4`, `WebM`, `MOV`), además de arrastrar y soltar o pegar desde el portapapeles (`Ctrl + V`).
- **Encuadre y transformación**: zoom (`1x` a `2.5x`), desplazamiento libre en el lienzo cuadrado (`512×512`) y modo espejo horizontal.
- **Fondos y transparencia**: selector de color de fondo (oscuro, blanco, verde o transparente).
- **Quitar fondo y borde**: eliminación automática de fondo por color/bordes (incluyendo detección de pantalla verde/azul) con control de sensibilidad y opción de **borde blanco** estilo sticker.
- **Borrador manual**: pincel ajustable para borrar partes específicas de la imagen.
- **Texto estilo meme**: texto superior e inferior en mayúsculas con contorno negro y selector de color (blanco, amarillo, rojo).
- **Animaciones para imágenes estáticas**: efectos de movimiento (*Quieto*, *Zoom*, *Rebote*, *Temblor*, *Giro*) exportados como WebP animado.
- **Recorte de video**: selección del fragmento exacto con sliders o campos manuales `min:seg.déc`, vista previa en bucle del tramo elegido y botón para aplicar ese mismo rango al audio.

### Editor de audio
- **Fuentes de audio**: carga archivos de audio o video desde tu equipo (extrayendo automáticamente la pista de audio del video), graba notas de voz desde el micrófono o elige audios desde la biblioteca integrada.
- **Recorte preciso**: visualización de forma de onda interactiva, sliders de inicio/fin y campos numéricos manuales en formato **minutos : segundos . décimas** (`min:seg.déc`).
- **Duración configurable**: límite máximo seleccionable entre **5s** y **10s**.
- **Efectos de voz y volumen**: filtros (*Normal*, *Ardilla*, *Grave*, *Eco*), botón de **Normalizar** picos y control de volumen manual de **0% a 300%** con botón de restablecimiento rápido al `100%`.
- **Escucha previa del recorte**: reproducción en bucle del fragmento con los efectos y volumen aplicados antes de compilar.

### Biblioteca integrada
- **Memes**: carga plantillas populares desde *Imgflip* y *Memegen* con buscador local.
- **GIFs animados**: búsqueda y tendencias mediante *GIPHY* y *Tenor* (configurando tus propias API keys gratuitas en `chrome.storage.local`).
- **Audios virales**: búsqueda y preescucha de sonidos desde *MyInstants*.

### Vista previa, envío e historial
- **Vista previa móvil**: simula cómo se verá y escuchará el sticker dentro de un chat de WhatsApp antes de enviarlo.
- **Metadatos del paquete**: guarda tus nombres de paquete y autor favoritos en chips de acceso rápido.
- **Opciones de destino**:
  - *Mi chat + Reenviar*: lo envía a tu propio chat y abre automáticamente el diálogo de reenvío de WhatsApp.
  - *Chat abierto*: envía directamente al chat activo en WhatsApp Web.
  - *Grupo / Chat*: selector de tus chats y grupos recientes.
  - *Comunidad*: envío mediante enlace de invitación `chat.whatsapp.com/...`.
- **Historial reciente**: conserva los últimos 8 stickers ligeros creados para reenviarlos en 1 clic.

---

## Privacidad

- Sin telemetría ni pings externos.
- Sin verificación remota de actualizaciones.
- Todas las conversiones de audio e imagen se ejecutan de forma local en tu navegador.
