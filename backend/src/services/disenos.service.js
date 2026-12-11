function mapearDiseno(fila) {
  if (!fila) return null;

  return {
    id: fila.id,
    nombre: fila.nombre,
    estilo: fila.estilo,
    colores: fila.colores,
    precioBase: fila.precio_base,
    estado: fila.estado,
    creadoEn: fila.creado_en,
    pedidosAsociados: fila.pedidos_asociados ?? 0
  };
}

const consultaBase = `
  SELECT d.id, d.nombre, d.estilo, d.colores, d.precio_base,
         d.estado, d.creado_en, COUNT(p.id) AS pedidos_asociados
  FROM disenos d
  LEFT JOIN pedidos p ON p.diseno_id = d.id
`;

export function listarDisenos(db, { incluirInactivos = false } = {}) {
  const filtro = incluirInactivos ? '' : "WHERE d.estado = 'activo'";
  const filas = db.prepare(`
    ${consultaBase}
    ${filtro}
    GROUP BY d.id
    ORDER BY d.id DESC
  `).all();

  return filas.map(mapearDiseno);
}

export function buscarDiseno(db, id) {
  const fila = db.prepare(`
    ${consultaBase}
    WHERE d.id = ?
    GROUP BY d.id
  `).get(id);

  return mapearDiseno(fila);
}

export function crearDiseno(db, datos) {
  const resultado = db.prepare(`
    INSERT INTO disenos (nombre, estilo, colores, precio_base, estado)
    VALUES (@nombre, @estilo, @colores, @precioBase, @estado)
  `).run(datos);

  return buscarDiseno(db, Number(resultado.lastInsertRowid));
}

export function actualizarDiseno(db, id, datos) {
  const resultado = db.prepare(`
    UPDATE disenos
    SET nombre = @nombre,
        estilo = @estilo,
        colores = @colores,
        precio_base = @precioBase,
        estado = @estado
    WHERE id = @id
  `).run({ ...datos, id });

  return resultado.changes ? buscarDiseno(db, id) : null;
}

export function eliminarDiseno(db, id) {
  const existe = db.prepare('SELECT id FROM disenos WHERE id = ?').get(id);
  if (!existe) return { resultado: 'no_existe', pedidosAsociados: 0 };

  const asociados = db.prepare(
    'SELECT COUNT(*) AS total FROM pedidos WHERE diseno_id = ?'
  ).get(id).total;

  if (asociados > 0) {
    return { resultado: 'con_pedidos', pedidosAsociados: asociados };
  }

  db.prepare('DELETE FROM disenos WHERE id = ?').run(id);
  return { resultado: 'eliminado', pedidosAsociados: 0 };
}
