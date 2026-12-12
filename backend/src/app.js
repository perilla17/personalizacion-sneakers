import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { readFileSync } from 'node:fs';
import healthRoutes from './routes/health.routes.js';
import pedidosRoutes from './routes/pedidos.routes.js';
import disenosRoutes from './routes/disenos.routes.js';
import { requireAuth } from './middleware/auth.middleware.js';
import db from './config/database.js';

const app = express();
const openApi = JSON.parse(
  readFileSync(new URL('./docs/openapi.json', import.meta.url), 'utf8')
);
const origenesPermitidos = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean)
]);

app.disable('x-powered-by');

app.use(cors({
  origin(origen, callback) {
    if (!origen || origenesPermitidos.has(origen)) return callback(null, true);
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.json({ limit: '20kb' }));
app.locals.db = db;

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApi, {
  swaggerOptions: { persistAuthorization: true }
}));
app.use('/api/health', healthRoutes);
// Los permisos por rol se aplican en cada ruta: los usuarios pueden consultar
// diseños activos y crear pedidos; el rol admin gestiona todo.
app.use('/api/disenos', requireAuth, disenosRoutes);
app.use('/api/pedidos', requireAuth, pedidosRoutes);

app.use((_req, res) => {
  res.status(404).json({ mensaje: 'Ruta no encontrada.' });
});

app.use((error, _req, res, _next) => {
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ mensaje: 'El cuerpo de la solicitud supera el límite permitido.' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'El cuerpo de la solicitud no contiene JSON válido.' });
  }

  console.error('Error de API:', error);
  return res.status(500).json({ mensaje: 'Error interno del servidor.' });
});

export default app;
