import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import { connectDb } from './config/db.js';
import { deactivateExpiredElections } from './utils/electionExpiry.js';

const PORT = Number(process.env.PORT) || 5000;

async function main() {
  await connectDb();

  const server = http.createServer(app);

  const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const io = new Server(server, {
    cors: { origin: origins, credentials: true },
  });

  app.set('io', io);

  setInterval(() => {
    deactivateExpiredElections().catch((e) => console.error('Election expiry job:', e));
  }, 60_000);

  io.on('connection', (socket) => {
    socket.on('join-election', (electionId) => {
      if (electionId && typeof electionId === 'string' && /^[a-f0-9]{24}$/i.test(electionId)) {
        socket.join(`election:${electionId}`);
      }
    });
  });

  server.listen(PORT, () => {
    console.log(`API + WebSocket listening on port ${PORT}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
