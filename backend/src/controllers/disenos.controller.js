import { validarDiseno, validarId } from '../validators/disenos.validator.js';
import * as servicio from '../services/disenos.service.js';
import { esAdmin } from '../middleware/auth.middleware.js';

const ID_INVALIDO = { mensaje: 'El identificador del diseño no es válido.' };
const NO_ENCONTRADO = { mensaje: 'No se encontró el diseño.' };

export function listar(req, res) {
  const incluirInactivos = esAdmin(req.user) && req.query.incluirInactivos === 'true';
  return res.json(servicio.listarDisenos(req.app.locals.db, { incluirInactivos }));
}

export function obtener(req, res) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json(ID_INVALIDO);
  const diseno = servicio.buscarDiseno(req.app.locals.db, id);
  if (!diseno || (diseno.estado !== 'activo' && !esAdmin(req.user))) {
    return res.status(404).json(NO_ENCONTRADO);
  }
  return res.json(diseno);
}

export function crear(req, res) {
  const { errores, datos } = validarDiseno(req.body ?? {});
  if (Object.keys(errores).length) return res.status(400).json({ mensaje: 'Revisa los datos del diseño.', errores });
  const diseno = servicio.crearDiseno(req.app.locals.db, datos);
  return res.status(201).json({ mensaje: 'Diseño registrado correctamente.', diseno });
}

export function actualizar(req, res) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json(ID_INVALIDO);
  const { errores, datos } = validarDiseno(req.body ?? {});
  if (Object.keys(errores).length) return res.status(400).json({ mensaje: 'Revisa los datos del diseño.', errores });
  const diseno = servicio.actualizarDiseno(req.app.locals.db, id, datos);
  if (!diseno) return res.status(404).json(NO_ENCONTRADO);
  return res.json({ mensaje: 'Diseño actualizado correctamente.', diseno });
}

export function eliminar(req, res) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json(ID_INVALIDO);
  const { resultado, pedidosAsociados } = servicio.eliminarDiseno(req.app.locals.db, id);
  if (resultado === 'no_existe') return res.status(404).json(NO_ENCONTRADO);
  if (resultado === 'con_pedidos') {
    return res.status(409).json({
      mensaje: 'No se puede eliminar este diseño porque ya tiene pedidos asociados. Puedes marcarlo como inactivo para conservar el historial.',
      pedidosAsociados
    });
  }
  return res.json({ mensaje: 'Diseño eliminado correctamente.' });
}
