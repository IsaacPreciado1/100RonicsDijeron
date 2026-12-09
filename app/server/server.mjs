// Servidor local de 100 Ronic Dijeron.
// - Sirve la app de Angular ya compilada (dist/app/browser).
// - Abre un WebSocket en /ws: el iPad manda el estado del juego y el servidor
//   lo reenvía a todas las pantallas. También lo guarda en disco para que el
//   juego sobreviva a recargas o reinicios.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const DIST = path.resolve(__dirname, '../dist/app/browser');
const STATE_FILE = path.resolve(__dirname, 'state.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

// ---------- Estado ----------
let state = null;
try {
  state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
} catch {
  state = null;
}
let saveTimer = null;
function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFile(STATE_FILE, JSON.stringify(state), () => {});
  }, 200);
}

// ---------- HTTP ----------
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.join(DIST, urlPath);
  if (!file.startsWith(DIST)) {
    res.writeHead(403).end();
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      // Rutas de Angular (/game, /ipad): siempre index.html
      if (path.extname(urlPath)) {
        res.writeHead(404).end('No encontrado');
        return;
      }
      file = path.join(DIST, 'index.html');
    }
    fs.readFile(file, (err2, data) => {
      if (err2) {
        res
          .writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
          .end('Falta compilar la app: corre "npm start" en la carpeta app.');
        return;
      }
      const ext = path.extname(file);
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
      });
      res.end(data);
    });
  });
});

// ---------- WebSocket ----------
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(msg) {
  const text = JSON.stringify(msg);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(text);
  }
}

wss.on('connection', (ws, req) => {
  const ip = req.socket.remoteAddress;
  console.log(`[ws] conectado: ${ip} (${wss.clients.size} clientes)`);
  ws.send(JSON.stringify({ type: 'state', state }));

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (msg.type === 'set' && msg.state) {
      state = msg.state;
      saveState();
      broadcast({ type: 'state', state });
    } else if (msg.type === 'reset') {
      state = null;
      saveState();
      broadcast({ type: 'state', state });
    } else if (msg.type === 'buzz') {
      // Reservado para los botones físicos del cara a cara.
      broadcast({ type: 'buzz', team: msg.team });
    }
  });

  ws.on('close', () => {
    console.log(`[ws] desconectado: ${ip} (${wss.clients.size} clientes)`);
  });
});

// Mantener vivas las conexiones (el iPad suele dormirse)
setInterval(() => {
  for (const client of wss.clients) {
    if (client.readyState === 1) client.ping();
  }
}, 15000);

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
  console.log('\n  100 RONIC DIJERON listo\n');
  console.log(`  Pantalla (esta PC):  http://localhost:${PORT}/game`);
  for (const ip of ips) {
    console.log(`  iPad (mismo WiFi):   http://${ip}:${PORT}/ipad`);
  }
  console.log('');
});
