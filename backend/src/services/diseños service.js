const COLUMNAS = `d.id, d.nombre, d.estilo, d.colores, d.precio_base, d.estado,
  (SELECT COUNT(*) FROM pedidos p WHERE p.diseno_id = d.id) AS pedidos_asociados`;

export function mapearDiseno(fila) {
  return {
    id: fila.id,
    nombre: fila.nombre,
    estilo: fila.estilo,
    colores: fila.colores,
    precioBase: fila.precio_base,
    estado: fila.estado,
    pedidosAsociados: fila.pedidos_asociados
  };
}

export function listarDisenos(db, { incluirInactivos = false } = {}) {
  const filtro = incluirInactivos ? '' : "WHERE d.estado = 'activo'";
  return db.prepare(`SELECT ${COLUMNAS} FROM disenos d ${filtro} ORDER BY d.nombre`).all().map(mapearDiseno);
}

export function buscarDiseno(db, id) {
  const fila = db.prepare(`SELECT ${COLUMNAS} FROM disenos d WHERE d.id = ?`).get(id);
  return fila ? mapearDiseno(fila) : null;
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
    UPDATE disenos SET nombre = @nombre, estilo = @estilo, colores = @colores,
      precio_base = @precioBase, estado = @estado
    WHERE id = @id
  `).run({ ...datos, id });
  return resultado.changes ? buscarDiseno(db, id) : null;
}

// Devuelve { resultado: 'eliminado' | 'no_existe' | 'con_pedidos' }.
// Se revisa antes de borrar para no depender solo del error de la llave foránea.
export function eliminarDiseno(db, id) {
  const diseno = buscarDiseno(db, id);
  if (!diseno) return { resultado: 'no_existe' };
  if (diseno.pedidosAsociados > 0) return { resultado: 'con_pedidos', pedidosAsociados: diseno.pedidosAsociados };
  db.prepare('DELETE FROM disenos WHERE id = ?').run(id);
  return { resultado: 'eliminado' };
}
