const API_URL = import.meta.env.VITE_API_URL || '/api';

export async function consultarEstadoApi() {
  const respuesta = await fetch(`${API_URL}/health`);

  if (!respuesta.ok) {
    throw new Error(`La API respondió con el estado ${respuesta.status}.`);
  }

  return respuesta.json();
}

async function solicitar(ruta, opciones = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: { 'Content-Type': 'application/json', ...opciones.headers }
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Comprueba que la API esté iniciada.');
  }

  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const detalle = datos.errores ? Object.values(datos.errores).join(' ') : '';
    const error = new Error([datos.mensaje, detalle].filter(Boolean).join(' ') || 'No fue posible completar la operación. Inténtalo de nuevo.');
    error.estado = respuesta.status;
    error.errores = datos.errores;
    throw error;
  }
  return datos;
}

export function consultarPedidos() {
  return solicitar('/pedidos');
}

export function consultarDisenos(incluirInactivos = false) {
  return solicitar(`/disenos${incluirInactivos ? '?incluirInactivos=true' : ''}`);
}

export function crearDiseno(diseno) {
  return solicitar('/disenos', { method: 'POST', body: JSON.stringify(diseno) });
}

export function actualizarDiseno(id, diseno) {
  return solicitar(`/disenos/${id}`, { method: 'PUT', body: JSON.stringify(diseno) });
}

export function eliminarDiseno(id) {
  return solicitar(`/disenos/${id}`, { method: 'DELETE' });
}

export function crearPedido(pedido) {
  return solicitar('/pedidos', { method: 'POST', body: JSON.stringify(pedido) });
}

export function actualizarPedido(id, pedido) {
  return solicitar(`/pedidos/${id}`, { method: 'PUT', body: JSON.stringify(pedido) });
}

export function eliminarPedido(id) {
  return solicitar(`/pedidos/${id}`, { method: 'DELETE' });
}
