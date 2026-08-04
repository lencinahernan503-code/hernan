const playBtn = document.getElementById('play');
const statusBadge = document.getElementById('status');
const statusText = statusBadge.querySelector('.status-text');
const audio = document.getElementById('audio');

const MIME_TYPE = 'audio/webm; codecs="opus"';
const MAX_BUFFER_SECONDS = 30;

function setStatus(text, live) {
  statusText.textContent = text;
  statusBadge.classList.toggle('live', live);
}

playBtn.addEventListener('click', () => {
  playBtn.disabled = true;
  setStatus('Conectando...', false);

  const mediaSource = new MediaSource();
  audio.src = URL.createObjectURL(mediaSource);

  mediaSource.addEventListener('sourceopen', () => {
    const sourceBuffer = mediaSource.addSourceBuffer(MIME_TYPE);
    const queue = [];

    function processQueue() {
      if (!sourceBuffer.updating && queue.length > 0) {
        sourceBuffer.appendBuffer(queue.shift());
      }
    }

    function trimBuffer() {
      if (sourceBuffer.updating || sourceBuffer.buffered.length === 0) return;
      const end = sourceBuffer.buffered.end(sourceBuffer.buffered.length - 1);
      const start = sourceBuffer.buffered.start(0);
      if (end - start > MAX_BUFFER_SECONDS) {
        sourceBuffer.remove(start, end - MAX_BUFFER_SECONDS);
      }
    }

    sourceBuffer.addEventListener('updateend', () => {
      trimBuffer();
      processQueue();
    });

    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${protocol}://${location.host}/listen`);
    ws.binaryType = 'arraybuffer';

    ws.addEventListener('open', () => {
      setStatus('Conectado, esperando audio...', false);
    });

    ws.addEventListener('message', (event) => {
      queue.push(event.data);
      processQueue();
      if (audio.paused) {
        audio.play().catch(() => {});
      }
      setStatus('Escuchando en vivo', true);
    });

    ws.addEventListener('close', () => {
      setStatus('Desconectado', false);
      playBtn.disabled = false;
    });

    ws.addEventListener('error', () => {
      setStatus('Error de conexión', false);
      playBtn.disabled = false;
    });
  });
});
