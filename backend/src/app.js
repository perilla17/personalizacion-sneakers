import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { readFileSync } from 'node:fs';
import healthRoutes from './routes/health.routes.js';
import pedidosRoutes from './routes/pedidos.routes.js';
import disenosRoutes from './routes/disenos.routes.js';
import db from './config/database.js';

const app = express();
const openApi = JSON.parse(
  readFileSync(new URL('./docs/openapi.json', import.meta.url), 'utf8')
);

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApi));
app.use('/api/health', healthRoutes);
app.use('/api/disenos', disenosRoutes);
app.use('/api/pedidos', pedidosRoutes);

app.use((_req, res) => {
  res.status(404).json({ mensaje: 'Ruta no encontrada.' });
});

app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'El cuerpo de la solicitud no contiene JSON válido.' });
  }

  console.error(error);
  return res.status(500).json({ mensaje: 'Error interno del servidor.' });
});

app.locals.db = db;

export default app;
