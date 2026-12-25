import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import healthRoutes from './routes/healthRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function buildAllowedOrigins() {
  return new Set(
    [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      env.clientUrl,
      env.appUrl,
    ].filter(Boolean)
  );
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = buildAllowedOrigins();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Serve generated assets from /src/assets so image paths work in both standalone & unified modes
  const srcAssetsDir = path.resolve(rootDir, 'src/assets');
  if (fs.existsSync(srcAssetsDir)) {
    app.use('/src/assets', express.static(srcAssetsDir));
  }

  // API Routes
  app.use('/api', healthRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/admin', adminRoutes);

  // Unknown API routes return JSON 404 before any optional SPA fallback
  app.use('/api/*', notFoundHandler);

  // Only mount Vite middleware or serve static dist when explicitly requested (SERVE_CLIENT=true).
  // Standalone backend development (default PORT=5000) never mounts Vite, preventing watcher restart loops.
  if (env.serveClient) {
    if (!env.isProduction) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        configFile: path.resolve(rootDir, 'vite.config.js'),
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(rootDir, 'dist');
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    app.get('/', (req, res) => {
      res.json({
        service: 'AABWATCH API',
        status: 'ok',
        health: '/api/health',
        frontendDevUrl: 'http://localhost:5173',
      });
    });
    app.use(notFoundHandler);
  }

  app.use(errorHandler);

  const server = app.listen(env.port, '0.0.0.0', () => {
    const modeLabel = env.serveClient ? 'unified (API + client)' : 'API-only';
    console.log(
      `AABWATCH backend running in ${modeLabel} mode on http://localhost:${env.port} (env: ${env.envSource})`
    );
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${env.port} is already in use. Stop the existing process or set a different PORT in server/.env.`
      );
    } else {
      console.error('AABWATCH server failed to bind:', err.message);
    }
    process.exit(1);
  });

  const shutdown = (signal) => {
    console.log(`Received ${signal}; shutting down AABWATCH server...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  const msg = reason instanceof Error ? reason.message : String(reason);
  console.error('[AABWATCH Unhandled Rejection]', msg);
});

startServer().catch((err) => {
  console.error('Failed to start AABWATCH server:', err.message);
  process.exit(1);
});
