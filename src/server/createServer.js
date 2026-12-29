import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { Server } from 'socket.io';
import GameManager from './classes/GameManager.js';
import registerHandlers from './handlers.js';

export default function createServer({
  publicDir = path.resolve('public'),
  distDir = path.resolve('dist'),
} = {}) {
  const app = express();
  app.use(express.static(distDir));
  app.use(express.static(publicDir));
  // Single Page Application: every other URL (/<room>/<player>) serves index.html.
  app.use((req, res) => res.sendFile(path.join(publicDir, 'index.html')));

  const httpServer = http.createServer(app);
  const io = new Server(httpServer);
  const games = new GameManager();
  registerHandlers(io, games);

  return { app, httpServer, io, games };
}
