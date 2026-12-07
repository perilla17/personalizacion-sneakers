import { Router } from 'express';

const router = Router();
const estadosValidos = new Set(['activo', 'inactivo']);

function mapearDiseno(diseno) {
  return {
    id: diseno.id,
    nombre: diseno.nombre,
    estilo: diseno.estilo,
    colores: diseno.colores,
    precioBase: diseno.precio_base,
    estado: diseno.estado
  };
}

function buscarDiseno(db, id) {
  return db.prepare('SELECT id, nombre, estilo, colores, precio_base, estado FROM disenos WHERE id = ?').get(id);
}

function validarDiseno(body) {
  const errores = {};
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  const estilo = typeof body.estilo === 'string' ? body.estilo.trim() : '';
  const colores = typeof body.colores === 'string' ? body.colores.trim() : '';
  const precioBase = Number(body.precioBase);
  const estado = body.estado ?? 'activo';

  if (!nombre || nombre.length > 100) errores.nombre = 'El nombre es obligatorio (máximo 100 caracteres).';
  if (!estilo || estilo.length > 80) errores.estilo = 'El estilo es obligatorio (máximo 80 caracteres).';
  if (!colores || colores.length > 120) errores.colores = 'Los colores son obligatorios (máximo 120 caracteres).';
  if (!Number.isFinite(precioBase) || precioBase <= 0) errores.precioBase = 'El precio debe ser un número mayor que cero.';
  if (!estadosValidos.has(estado)) errores.estado = 'El estado debe ser activo o inactivo.';

  return { errores, datos: { nombre, estilo, colores, precioBase, estado } };
}

router.get('/', (req, res) => {
  const db = req.app.locals.db;
  const incluirInactivos = req.query.incluirInactivos === 'true';
  const disenos = incluirInactivos
    ? db.prepare('SELECT id, nombre, estilo, colores, precio_base, estado FROM disenos ORDER BY nombre').all()
    : db.prepare("SELECT id, nombre, estilo, colores, precio_base, estado FROM disenos WHERE estado = 'activo' ORDER BY nombre").all();

  return res.json(disenos.map(mapearDiseno));
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ mensaje: 'El identificador del diseño no es válido.' });
  const diseno = buscarDiseno(req.app.locals.db, id);
  if (!diseno) return res.status(404).json({ mensaje: 'No se encontró el diseño.' });
  return res.json(mapearDiseno(diseno));
});

router.post('/', (req, res) => {
  const { errores, datos } = validarDiseno(req.body ?? {});
  if (Object.keys(errores).length) return res.status(400).json({ mensaje: 'Revisa los datos del diseño.', errores });

  const db = req.app.locals.db;
  const resultado = db.prepare(`
    INSERT INTO disenos (nombre, estilo, colores, precio_base, estado)
    VALUES (@nombre, @estilo, @colores, @precioBase, @estado)
  `).run(datos);
  return res.status(201).json({ mensaje: 'Diseño registrado correctamente.', diseno: mapearDiseno(buscarDiseno(db, resultado.lastInsertRowid)) });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ mensaje: 'El identificador del diseño no es válido.' });
  const { errores, datos } = validarDiseno(req.body ?? {});
  if (Object.keys(errores).length) return res.status(400).json({ mensaje: 'Revisa los datos del diseño.', errores });

  const db = req.app.locals.db;
  if (!buscarDiseno(db, id)) return res.status(404).json({ mensaje: 'No se encontró el diseño.' });
  db.prepare(`
    UPDATE disenos SET nombre = @nombre, estilo = @estilo, colores = @colores,
      precio_base = @precioBase, estado = @estado
    WHERE id = @id
  `).run({ ...datos, id });
  return res.json({ mensaje: 'Diseño actualizado correctamente.', diseno: mapearDiseno(buscarDiseno(db, id)) });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ mensaje: 'El identificador del diseño no es válido.' });

  try {
    const resultado = req.app.locals.db.prepare('DELETE FROM disenos WHERE id = ?').run(id);
    if (!resultado.changes) return res.status(404).json({ mensaje: 'No se encontró el diseño.' });
    return res.json({ mensaje: 'Diseño eliminado correctamente.' });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return res.status(409).json({ mensaje: 'No se puede eliminar este diseño porque ya tiene pedidos asociados. Puedes marcarlo como inactivo.' });
    }
    throw error;
  }
});

export default router;
