import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const portFlagIdx = process.argv.indexOf('--port');
const cliPort = portFlagIdx >= 0 ? Number(process.argv[portFlagIdx + 1]) : NaN;
const PORT = (Number.isFinite(cliPort) && cliPort > 0 ? cliPort : Number(process.env.PORT)) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface Room {
  code: string;
  host: WebSocket | null;
  guest: WebSocket | null;
  spectators: Set<WebSocket>;
  p1Id: string;
  p2Id: string;
  p1Handle: string;
  p2Handle: string;
  stageId: string;
  p1Ready: boolean;
  p2Ready: boolean;
  seed: number;
  inMatch: boolean;
}

const rooms = new Map<string, Room>();
const clientRoom = new Map<WebSocket, { code: string; role: 'host' | 'guest' | 'spectator' }>();
let quickQueue: { ws: WebSocket; handle: string } | null = null;

function sanitizeHandleServer(raw: unknown, fallback: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_\- ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  return cleaned.length >= 2 ? cleaned : fallback;
}

function makeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(out) ? makeCode() : out;
}

function send(ws: WebSocket | null, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: Room, payload: unknown, except?: WebSocket) {
  if (room.host && room.host !== except) send(room.host, payload);
  if (room.guest && room.guest !== except) send(room.guest, payload);
  for (const sp of room.spectators) {
    if (sp !== except) send(sp, payload);
  }
}

function leaveCurrentRoom(ws: WebSocket) {
  if (quickQueue?.ws === ws) quickQueue = null;
  const info = clientRoom.get(ws);
  if (!info) return;
  clientRoom.delete(ws);
  const room = rooms.get(info.code);
  if (!room) return;

  if (info.role === 'host') {
    room.host = null;
    broadcastRoom(room, { type: 'room:peerLeft', role: 'host' }, ws);
  } else if (info.role === 'guest') {
    room.guest = null;
    room.p2Handle = 'Player 2';
    room.p2Ready = false;
    room.inMatch = false;
    broadcastRoom(room, { type: 'room:peerLeft', role: 'guest' }, ws);
  } else {
    room.spectators.delete(ws);
    broadcastRoom(room, { type: 'room:spectators', count: room.spectators.size });
  }

  if (!room.host && !room.guest && room.spectators.size === 0) {
    rooms.delete(room.code);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const hmrNoopWss = new WebSocketServer({
    noServer: true,
    handleProtocols: (protocols) => (protocols.has('vite-hmr') ? 'vite-hmr' : false),
  });

  hmrNoopWss.on('error', () => {});
  wss.on('error', () => {});

  hmrNoopWss.on('connection', (ws) => {
    ws.on('error', () => {});
    try {
      ws.send(JSON.stringify({ type: 'connected' }));
    } catch {
      // Ignore closed socket
    }
  });

  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => {});
    try {
      const pathname = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`).pathname;
      if (pathname === '/ws') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      } else if (!isProd && String(req.headers['sec-websocket-protocol'] || '').includes('vite-hmr')) {
        hmrNoopWss.handleUpgrade(req, socket, head, (ws) => {
          hmrNoopWss.emit('connection', ws, req);
        });
      } else {
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    ws.on('error', () => {
      leaveCurrentRoom(ws);
    });
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'room:create') {
        leaveCurrentRoom(ws);
        const code = makeCode();
        const p1Handle = sanitizeHandleServer(msg.handle, 'Player 1');
        const room: Room = {
          code,
          host: ws,
          guest: null,
          spectators: new Set(),
          p1Id: 'ichigo',
          p2Id: 'ulquiorra',
          p1Handle,
          p2Handle: 'Player 2',
          stageId: 'seireitei',
          p1Ready: false,
          p2Ready: false,
          seed: Math.floor(Math.random() * 1_000_000) + 1,
          inMatch: false,
        };
        rooms.set(code, room);
        clientRoom.set(ws, { code, role: 'host' });
        send(ws, { type: 'room:created', code, role: 'host', p1Handle });
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room || !room.host) {
          send(ws, { type: 'room:error', error: 'Room not found' });
          return;
        }
        leaveCurrentRoom(ws);
        if (!room.guest) {
          room.guest = ws;
          room.p2Handle = sanitizeHandleServer(msg.handle, 'Player 2');
          clientRoom.set(ws, { code, role: 'guest' });
          send(ws, {
            type: 'room:joined',
            code,
            role: 'guest',
            p1Id: room.p1Id,
            p2Id: room.p2Id,
            p1Handle: room.p1Handle,
            p2Handle: room.p2Handle,
            stageId: room.stageId,
          });
          send(room.host, {
            type: 'room:opponentJoined',
            p1Handle: room.p1Handle,
            p2Handle: room.p2Handle,
          });
        } else {
          room.spectators.add(ws);
          clientRoom.set(ws, { code, role: 'spectator' });
          send(ws, {
            type: 'room:joined',
            code,
            role: 'spectator',
            p1Id: room.p1Id,
            p2Id: room.p2Id,
            p1Handle: room.p1Handle,
            p2Handle: room.p2Handle,
            stageId: room.stageId,
            inMatch: room.inMatch,
            seed: room.seed,
          });
          broadcastRoom(room, { type: 'room:spectators', count: room.spectators.size });
        }
        return;
      }

      if (type === 'room:quickmatch') {
        leaveCurrentRoom(ws);
        const myHandle = sanitizeHandleServer(msg.handle, 'Fighter');
        if (quickQueue && quickQueue.ws !== ws && quickQueue.ws.readyState === WebSocket.OPEN) {
          const hostEntry = quickQueue;
          quickQueue = null;
          const code = makeCode();
          const room: Room = {
            code,
            host: hostEntry.ws,
            guest: ws,
            spectators: new Set(),
            p1Id: 'ichigo',
            p2Id: 'ulquiorra',
            p1Handle: hostEntry.handle,
            p2Handle: myHandle,
            stageId: 'las-noches',
            p1Ready: false,
            p2Ready: false,
            seed: Math.floor(Math.random() * 1_000_000) + 1,
            inMatch: false,
          };
          rooms.set(code, room);
          clientRoom.set(hostEntry.ws, { code, role: 'host' });
          clientRoom.set(ws, { code, role: 'guest' });
          send(hostEntry.ws, {
            type: 'room:matched',
            code,
            role: 'host',
            p1Handle: room.p1Handle,
            p2Handle: room.p2Handle,
          });
          send(ws, {
            type: 'room:matched',
            code,
            role: 'guest',
            p1Handle: room.p1Handle,
            p2Handle: room.p2Handle,
          });
        } else {
          quickQueue = { ws, handle: myHandle };
          send(ws, { type: 'room:queued' });
        }
        return;
      }

      if (type === 'room:leave') {
        leaveCurrentRoom(ws);
        return;
      }

      const info = clientRoom.get(ws);
      if (!info) return;
      const room = rooms.get(info.code);
      if (!room) return;

      if (type === 'room:pick') {
        if (info.role === 'host') {
          if (typeof msg.fighterId === 'string') room.p1Id = msg.fighterId;
          if (typeof msg.stageId === 'string') room.stageId = msg.stageId;
          if (typeof msg.ready === 'boolean') room.p1Ready = msg.ready;
        } else if (info.role === 'guest') {
          if (typeof msg.fighterId === 'string') room.p2Id = msg.fighterId;
          if (typeof msg.ready === 'boolean') room.p2Ready = msg.ready;
        }
        broadcastRoom(room, {
          type: 'room:lobbyState',
          p1Id: room.p1Id,
          p2Id: room.p2Id,
          p1Handle: room.p1Handle,
          p2Handle: room.p2Handle,
          stageId: room.stageId,
          p1Ready: room.p1Ready,
          p2Ready: room.p2Ready,
        });

        if (room.host && room.guest && room.p1Ready && room.p2Ready && !room.inMatch) {
          broadcastRoom(room, {
            type: 'room:stageSelect',
            p1Id: room.p1Id,
            p2Id: room.p2Id,
            stageId: room.stageId,
          });
        }
        return;
      }

      if (type === 'room:confirmStage' && info.role === 'host') {
        if (typeof msg.stageId === 'string') room.stageId = msg.stageId;
        if (room.host && room.guest && !room.inMatch) {
          room.inMatch = true;
          room.seed = Math.floor(Math.random() * 1_000_000) + 1;
          broadcastRoom(room, {
            type: 'room:startMatch',
            p1Id: room.p1Id,
            p2Id: room.p2Id,
            stageId: room.stageId,
            seed: room.seed,
          });
        }
        return;
      }

      if (type === 'room:backToCharSelect' && (info.role === 'host' || info.role === 'guest')) {
        room.p1Ready = false;
        room.p2Ready = false;
        room.inMatch = false;
        broadcastRoom(room, {
          type: 'room:lobbyState',
          p1Id: room.p1Id,
          p2Id: room.p2Id,
          p1Handle: room.p1Handle,
          p2Handle: room.p2Handle,
          stageId: room.stageId,
          p1Ready: false,
          p2Ready: false,
        });
        broadcastRoom(room, { type: 'room:charSelect' });
        return;
      }

      if (type === 'room:input') {
        // Relay fighter input to peer + spectators
        broadcastRoom(
          room,
          {
            type: 'room:input',
            side: info.role === 'host' ? 0 : 1,
            input: Number(msg.input) || 0,
            frame: Number(msg.frame) || 0,
          },
          ws
        );
        return;
      }

      if (type === 'room:sync' && info.role === 'host') {
        // Authoritative periodic state reconciliation from host to guest & spectators
        broadcastRoom(room, { type: 'room:sync', snapshot: msg.snapshot }, ws);
        return;
      }

      if (type === 'room:rematch') {
        room.seed = Math.floor(Math.random() * 1_000_000) + 1;
        room.inMatch = true;
        broadcastRoom(room, {
          type: 'room:startMatch',
          p1Id: room.p1Id,
          p2Id: room.p2Id,
          stageId: room.stageId,
          seed: room.seed,
        });
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(ws);
    });
  });

  if (!isProd) {
    const vitePromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      return createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          allowedHosts: true,
        },
        appType: 'spa',
      });
    })();

    // Prevent Vite 8's client script from trying to connect to port 24678 when HMR is disabled
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const vite = await vitePromise;
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const patched = result.code.replace(
          /transport\.connect\(createHMRHandler\(handleMessage\)\);?/g,
          '/* HMR disabled */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Bleach Piexel server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
