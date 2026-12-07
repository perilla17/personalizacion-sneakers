import { Router } from 'express';

const router = Router();
const estadosPermitidos = new Set(['pendiente', 'en_proceso', 'completado', 'cancelado']);

function mapearPedido(pedido) {
  return {
    id: pedido.id,
    cliente: pedido.cliente,
    disenoId: pedido.diseno_id,
    disenoNombre: pedido.diseno_nombre,
    estilo: pedido.estilo,
    talla: pedido.talla,
    fecha: pedido.fecha,
    estado: pedido.estado,
    creadoEn: pedido.creado_en
  };
}

function validarDatos(body) {
  const errores = {};
  const cliente = typeof body.cliente === 'string' ? body.cliente.trim() : '';
  const talla = typeof body.talla === 'string' ? body.talla.trim() : '';
  const fecha = typeof body.fecha === 'string' ? body.fecha : '';
  const disenoId = Number(body.disenoId);
  const estado = body.estado ?? 'pendiente';

  if (!cliente || cliente.length > 120) errores.cliente = 'El cliente es obligatorio (máximo 120 caracteres).';
  if (!Number.isInteger(disenoId) || disenoId < 1) errores.disenoId = 'Selecciona un diseño válido.';
  if (!talla || talla.length > 20) errores.talla = 'La talla es obligatoria (máximo 20 caracteres).';
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia));
  const fechaValida = /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    && fechaUtc.getUTCFullYear() === anio
    && fechaUtc.getUTCMonth() === mes - 1
    && fechaUtc.getUTCDate() === dia;
  if (!fechaValida) {
    errores.fecha = 'Indica una fecha válida en formato AAAA-MM-DD.';
  }
  if (!estadosPermitidos.has(estado)) errores.estado = 'El estado del pedido no es válido.';

  return { errores, datos: { cliente, disenoId, talla, fecha, estado } };
}

function buscarPedido(db, id) {
  return db.prepare(`
    SELECT p.id, p.cliente, p.diseno_id, d.nombre AS diseno_nombre,
           d.estilo, p.talla, p.fecha, p.estado, p.creado_en
    FROM pedidos p JOIN disenos d ON d.id = p.diseno_id
    WHERE p.id = ?
  `).get(id);
}

function validarDisenoActivo(db, disenoId, res) {
  const diseno = db.prepare('SELECT id, estado FROM disenos WHERE id = ?').get(disenoId);
  if (!diseno) {
    res.status(400).json({ mensaje: 'El diseño seleccionado no existe.', campo: 'disenoId' });
    return false;
  }
  if (diseno.estado !== 'activo') {
    res.status(400).json({ mensaje: 'No se puede pedir un diseño inactivo.', campo: 'disenoId' });
    return false;
  }
  return true;
}

router.get('/', (req, res) => {
  const pedidos = req.app.locals.db.prepare(`
    SELECT p.id, p.cliente, p.diseno_id, d.nombre AS diseno_nombre,
           d.estilo, p.talla, p.fecha, p.estado, p.creado_en
    FROM pedidos p JOIN disenos d ON d.id = p.diseno_id
    ORDER BY p.fecha DESC, p.id DESC
  `).all();
  return res.json(pedidos.map(mapearPedido));
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ mensaje: 'El identificador del pedido no es válido.' });
  const pedido = buscarPedido(req.app.locals.db, id);
  if (!pedido) return res.status(404).json({ mensaje: 'No se encontró el pedido.' });
  return res.json(mapearPedido(pedido));
});

router.post('/', (req, res) => {
  const { errores, datos } = validarDatos(req.body ?? {});
  if (Object.keys(errores).length) return res.status(400).json({ mensaje: 'Revisa los datos del pedido.', errores });
  const db = req.app.locals.db;
  if (!validarDisenoActivo(db, datos.disenoId, res)) return;

  const resultado = db.prepare(`
    INSERT INTO pedidos (cliente, diseno_id, talla, fecha, estado)
    VALUES (@cliente, @disenoId, @talla, @fecha, @estado)
  `).run(datos);
  return res.status(201).json({ mensaje: 'Pedido registrado correctamente.', pedido: mapearPedido(buscarPedido(db, resultado.lastInsertRowid)) });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ mensaje: 'El identificador del pedido no es válido.' });
  const { errores, datos } = validarDatos(req.body ?? {});
  if (Object.keys(errores).length) return res.status(400).json({ mensaje: 'Revisa los datos del pedido.', errores });
  const db = req.app.locals.db;
  if (!buscarPedido(db, id)) return res.status(404).json({ mensaje: 'No se encontró el pedido.' });
  if (!validarDisenoActivo(db, datos.disenoId, res)) return;

  db.prepare(`
    UPDATE pedidos SET cliente = @cliente, diseno_id = @disenoId,
      talla = @talla, fecha = @fecha, estado = @estado
    WHERE id = @id
  `).run({ ...datos, id });
  return res.json({ mensaje: 'Pedido actualizado correctamente.', pedido: mapearPedido(buscarPedido(db, id)) });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ mensaje: 'El identificador del pedido no es válido.' });
  const resultado = req.app.locals.db.prepare('DELETE FROM pedidos WHERE id = ?').run(id);
  if (!resultado.changes) return res.status(404).json({ mensaje: 'No se encontró el pedido.' });
  return res.json({ mensaje: 'Pedido eliminado correctamente.' });
});

export default router;
