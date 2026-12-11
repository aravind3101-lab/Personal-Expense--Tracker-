import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './app.js';
import { createDatabase, resolveDefaultDbPath } from './db/connection.js';

const PORT = Number(process.env.PORT || 3001);
const dbPath = resolveDefaultDbPath();
const db = createDatabase(dbPath);
const { app } = createApp(db);

if (!process.env.VERCEL) {
  // Serve built frontend if present (local production mode)
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const clientDistPath = path.resolve(__dirname, '../../client/dist');

  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*splat', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, () => {
    console.log(`Expense Tracker API listening on http://localhost:${PORT}`);
    console.log(`SQLite database: ${dbPath}`);
  });

  const shutdown = () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

export default app;
