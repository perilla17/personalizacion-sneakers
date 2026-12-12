function mapearPedido(fila) {
  if (!fila) return null;

  return {
    id: fila.id,
    cliente: fila.cliente,
    disenoId: fila.diseno_id,
    disenoNombre: fila.diseno_nombre,
    estilo: fila.estilo,
    talla: fila.talla,
    fecha: fila.fecha,
    estado: fila.estado,
    creadoEn: fila.creado_en,
    usuarioId: fila.usuario_id ?? null
  };
}

const consultaPedido = 'SELECT p.id, p.cliente, p.diseno_id, d.nombre AS diseno_nombre, d.estilo, p.talla, p.fecha, p.estado, p.creado_en, p.usuario_id FROM pedidos p JOIN disenos d ON d.id = p.diseno_id';

export function listarPedidos(db, { usuarioId = null } = {}) {
  const filas = usuarioId
    ? db.prepare(consultaPedido + ' WHERE p.usuario_id = ? ORDER BY p.fecha DESC, p.id DESC').all(usuarioId)
    : db.prepare(consultaPedido + ' ORDER BY p.fecha DESC, p.id DESC').all();
  return filas.map(mapearPedido);
}

export function buscarPedido(db, id) {
  return mapearPedido(db.prepare(consultaPedido + ' WHERE p.id = ?').get(id));
}

function revisarDisenoActivo(db, disenoId) {
  const diseno = db.prepare('SELECT id, estado FROM disenos WHERE id = ?').get(disenoId);
  if (!diseno) return { resultado: 'diseno_inexistente' };
  if (diseno.estado !== 'activo') return { resultado: 'diseno_inactivo' };
  return { resultado: 'valido' };
}

export function crearPedido(db, datos, usuarioId = null) {
  const revision = revisarDisenoActivo(db, datos.disenoId);
  if (revision.resultado !== 'valido') return revision;

  const insercion = db.prepare(
    'INSERT INTO pedidos (cliente, diseno_id, talla, fecha, estado, usuario_id) VALUES (@cliente, @disenoId, @talla, @fecha, @estado, @usuarioId)'
  ).run({ ...datos, usuarioId });

  return {
    resultado: 'creado',
    pedido: buscarPedido(db, Number(insercion.lastInsertRowid))
  };
}

export function actualizarPedido(db, id, datos) {
  if (!buscarPedido(db, id)) return { resultado: 'no_existe' };

  const revision = revisarDisenoActivo(db, datos.disenoId);
  if (revision.resultado !== 'valido') return revision;

  db.prepare(
    'UPDATE pedidos SET cliente = @cliente, diseno_id = @disenoId, talla = @talla, fecha = @fecha, estado = @estado WHERE id = @id'
  ).run({ ...datos, id });

  return { resultado: 'actualizado', pedido: buscarPedido(db, id) };
}

export function eliminarPedido(db, id) {
  const resultado = db.prepare('DELETE FROM pedidos WHERE id = ?').run(id);
  return resultado.changes > 0;
}
