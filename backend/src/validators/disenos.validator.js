export const ESTADOS_DISENO = ['activo', 'inactivo'];

function textoObligatorio(valor, maximo, etiqueta) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  if (!texto || texto.length > maximo) {
    return { error: `${etiqueta} es obligatorio (máximo ${maximo} caracteres).` };
  }
  return { valor: texto };
}

// Solo acepta números reales o cadenas numéricas simples ("180000", "99.5").
// Rechaza true/false, null, arreglos, "1e3", "" y similares.
export function convertirPrecio(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string' && /^\d+(\.\d+)?$/.test(valor.trim())) return Number(valor);
  return NaN;
}

export function validarDiseno(body = {}) {
  const errores = {};
  const nombre = textoObligatorio(body.nombre, 100, 'El nombre');
  const estilo = textoObligatorio(body.estilo, 80, 'El estilo');
  const colores = textoObligatorio(body.colores, 120, 'Los colores');
  const precioBase = convertirPrecio(body.precioBase);
  const estado = body.estado ?? 'activo';

  if (nombre.error) errores.nombre = nombre.error;
  if (estilo.error) errores.estilo = estilo.error;
  if (colores.error) errores.colores = colores.error;
  if (!Number.isFinite(precioBase) || precioBase <= 0) {
    errores.precioBase = 'El precio base debe ser un número mayor que cero.';
  }
  if (!ESTADOS_DISENO.includes(estado)) errores.estado = 'El estado debe ser activo o inactivo.';

  return {
    errores,
    datos: {
      nombre: nombre.valor ?? '',
      estilo: estilo.valor ?? '',
      colores: colores.valor ?? '',
      precioBase,
      estado
    }
  };
}

export function validarId(valor) {
  const id = Number(valor);
  return Number.isInteger(id) && id >= 1 ? id : null;
}
