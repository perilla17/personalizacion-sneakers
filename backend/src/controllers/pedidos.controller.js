import { validarIdPedido, validarPedido } from '../validators/pedidos.validator.js';
import * as servicio from '../services/pedidos.service.js';

const NO_ENCONTRADO = { mensaje: 'No se encontró el pedido.' };

function responderErrorDiseno(res, resultado) {
  if (resultado === 'diseno_inexistente') {
    return res.status(400).json({ mensaje: 'El diseño seleccionado no existe.', campo: 'disenoId' });
  }
  if (resultado === 'diseno_inactivo') {
    return res.status(400).json({ mensaje: 'No se puede pedir un diseño inactivo.', campo: 'disenoId' });
  }
  return null;
}

export function listar(req, res) {
  return res.json(servicio.listarPedidos(req.app.locals.db));
}

export function obtener(req, res) {
  const id = validarIdPedido(req.params.id);
  if (!id) return res.status(400).json({ mensaje: 'El identificador del pedido no es válido.' });

  const pedido = servicio.buscarPedido(req.app.locals.db, id);
  return pedido ? res.json(pedido) : res.status(404).json(NO_ENCONTRADO);
}

export function crear(req, res) {
  const { errores, datos } = validarPedido(req.body ?? {});
  if (Object.keys(errores).length) {
    return res.status(400).json({ mensaje: 'Revisa los datos del pedido.', errores });
  }

  const resultado = servicio.crearPedido(req.app.locals.db, datos);
  const errorDiseno = responderErrorDiseno(res, resultado.resultado);
  if (errorDiseno) return errorDiseno;

  return res.status(201).json({
    mensaje: 'Pedido registrado correctamente.',
    pedido: resultado.pedido
  });
}

export function actualizar(req, res) {
  const id = validarIdPedido(req.params.id);
  if (!id) return res.status(400).json({ mensaje: 'El identificador del pedido no es válido.' });

  const { errores, datos } = validarPedido(req.body ?? {});
  if (Object.keys(errores).length) {
    return res.status(400).json({ mensaje: 'Revisa los datos del pedido.', errores });
  }

  const resultado = servicio.actualizarPedido(req.app.locals.db, id, datos);
  if (resultado.resultado === 'no_existe') return res.status(404).json(NO_ENCONTRADO);

  const errorDiseno = responderErrorDiseno(res, resultado.resultado);
  if (errorDiseno) return errorDiseno;

  return res.json({
    mensaje: 'Pedido actualizado correctamente.',
    pedido: resultado.pedido
  });
}

export function eliminar(req, res) {
  const id = validarIdPedido(req.params.id);
  if (!id) return res.status(400).json({ mensaje: 'El identificador del pedido no es válido.' });
  if (!servicio.eliminarPedido(req.app.locals.db, id)) {
    return res.status(404).json(NO_ENCONTRADO);
  }
  return res.json({ mensaje: 'Pedido eliminado correctamente.' });
}
