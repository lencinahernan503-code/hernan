const http = require('http');
const express = require('express');
const { WebSocketServer, WebSocket } = require('ws');

const app = express();
app.use(express.static('public'));

const RADIO_BROWSER_API = 'https://de1.api.radio-browser.info';

app.get('/api/stations/search', async (req, res) => {
  const name = typeof req.query.name === 'string' ? req.query.name : '';
  const tagList = typeof req.query.tag === 'string' ? req.query.tag : '';
  const params = new URLSearchParams({
    limit: '30',
    hidebroken: 'true',
    order: 'clickcount',
    reverse: 'true',
  });
  if (name) params.set('name', name);
  if (tagList) params.set('tagList', tagList);

  try {
    const response = await fetch(`${RADIO_BROWSER_API}/json/stations/search?${params}`, {
      headers: { 'User-Agent': 'mi-radio-app/1.0' },
    });
    if (!response.ok) throw new Error(`Upstream status ${response.status}`);
    const stations = await response.json();
    res.json(stations);
  } catch (err) {
    console.error('Error buscando emisoras:', err.message);
    res.status(502).json({ error: 'No se pudo consultar el directorio de emisoras' });
  }
});

const server = http.createServer(app);

const broadcastWss = new WebSocketServer({ noServer: true });
const listenWss = new WebSocketServer({ noServer: true });

let broadcaster = null;
const listeners = new Set();

broadcastWss.on('connection', (ws) => {
  if (broadcaster) {
    broadcaster.close(1000, 'Reemplazado por un nuevo locutor');
  }
  broadcaster = ws;
  console.log('Locutor conectado');

  ws.on('message', (data) => {
    for (const listener of listeners) {
      if (listener.readyState === WebSocket.OPEN) {
        listener.send(data);
      }
    }
  });

  ws.on('close', () => {
    if (broadcaster === ws) broadcaster = null;
    console.log('Locutor desconectado');
  });
});

listenWss.on('connection', (ws) => {
  listeners.add(ws);
  console.log(`Oyente conectado (total: ${listeners.size})`);

  ws.on('close', () => {
    listeners.delete(ws);
    console.log(`Oyente desconectado (total: ${listeners.size})`);
  });
});

server.on('upgrade', (request, socket, head) => {
  const { pathname } = new URL(request.url, `http://${request.headers.host}`);

  if (pathname === '/broadcast') {
    broadcastWss.handleUpgrade(request, socket, head, (ws) => {
      broadcastWss.emit('connection', ws, request);
    });
  } else if (pathname === '/listen') {
    listenWss.handleUpgrade(request, socket, head, (ws) => {
      listenWss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Radio corriendo en http://localhost:${PORT}`);
});
