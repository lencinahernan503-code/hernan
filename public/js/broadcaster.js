const startBtn = document.getElementById('start');
const stopBtn = document.getElementById('stop');
const statusBadge = document.getElementById('status');
const statusText = statusBadge.querySelector('.status-text');

let mediaRecorder = null;
let ws = null;

function setStatus(text, live) {
  statusText.textContent = text;
  statusBadge.classList.toggle('live', live);
}

function pickMimeType() {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

startBtn.addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${protocol}://${location.host}/broadcast`);

    ws.addEventListener('open', () => {
      setStatus('Transmitiendo en vivo', true);
      const mimeType = pickMimeType();
      mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      mediaRecorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0 && ws.readyState === WebSocket.OPEN) {
          ws.send(event.data);
        }
      });

      mediaRecorder.start(250);
      startBtn.disabled = true;
      startBtn.classList.add('recording');
      stopBtn.disabled = false;
    });

    ws.addEventListener('close', () => {
      setStatus('Desconectado', false);
      startBtn.disabled = false;
      startBtn.classList.remove('recording');
      stopBtn.disabled = true;
    });

    ws.addEventListener('error', () => {
      setStatus('Error de conexión', false);
    });
  } catch (err) {
    setStatus(`No se pudo acceder al micrófono: ${err.message}`, false);
  }
});

stopBtn.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  if (ws) {
    ws.close();
  }
});
