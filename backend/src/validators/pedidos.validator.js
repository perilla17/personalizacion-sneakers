export const ESTADOS_PEDIDO = ['pendiente', 'en_proceso', 'completado', 'cancelado'];

export function validarIdPedido(valor) {
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validarFecha(fecha) {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia));
  return fechaUtc.getUTCFullYear() === anio
    && fechaUtc.getUTCMonth() === mes - 1
    && fechaUtc.getUTCDate() === dia;
}

export function validarPedido(body = {}) {
  const errores = {};
  const cliente = typeof body.cliente === 'string' ? body.cliente.trim() : '';
  const talla = typeof body.talla === 'string' ? body.talla.trim() : '';
  const fecha = typeof body.fecha === 'string' ? body.fecha : '';
  const disenoId = Number(body.disenoId);
  const estado = body.estado ?? 'pendiente';

  if (!cliente || cliente.length > 120) {
    errores.cliente = 'El cliente es obligatorio (máximo 120 caracteres).';
  }
  if (!Number.isSafeInteger(disenoId) || disenoId < 1) {
    errores.disenoId = 'Selecciona un diseño válido.';
  }
  if (!talla || talla.length > 20) {
    errores.talla = 'La talla es obligatoria (máximo 20 caracteres).';
  }
  if (!validarFecha(fecha)) {
    errores.fecha = 'Indica una fecha válida en formato AAAA-MM-DD.';
  }
  if (!ESTADOS_PEDIDO.includes(estado)) {
    errores.estado = 'El estado del pedido no es válido.';
  }

  return {
    errores,
    datos: { cliente, disenoId, talla, fecha, estado }
  };
}
