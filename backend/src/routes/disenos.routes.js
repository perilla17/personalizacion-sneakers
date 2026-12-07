import { Router } from 'express';

const router = Router();

// El formulario de pedidos solo debe recibir diseños que se puedan solicitar.
router.get('/', (req, res) => {
  const db = req.app.locals.db;
  const incluirInactivos = req.query.incluirInactivos === 'true';
  const disenos = incluirInactivos
    ? db.prepare('SELECT id, nombre, estilo, colores, precio_base, estado FROM disenos ORDER BY nombre').all()
    : db.prepare("SELECT id, nombre, estilo, colores, precio_base, estado FROM disenos WHERE estado = 'activo' ORDER BY nombre").all();

  return res.json(disenos.map((diseno) => ({
    id: diseno.id,
    nombre: diseno.nombre,
    estilo: diseno.estilo,
    colores: diseno.colores,
    precioBase: diseno.precio_base,
    estado: diseno.estado
  })));
});

export default router;
