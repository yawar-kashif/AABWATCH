import { env, getServiceStatus } from '../config/env.js';

export function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'AABWATCH API',
    mode: env.serveClient ? 'unified' : 'api-only',
    port: env.port,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    ...getServiceStatus(),
  });
}
