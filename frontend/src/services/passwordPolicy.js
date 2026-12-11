const REQUISITOS = [
  {
    validar: (valor) => valor.length >= 8,
    texto: 'tener al menos 8 caracteres'
  },
  {
    validar: (valor) => /[a-z]/.test(valor),
    texto: 'incluir una letra minúscula'
  },
  {
    validar: (valor) => /[A-Z]/.test(valor),
    texto: 'incluir una letra mayúscula'
  },
  {
    validar: (valor) => /\d/.test(valor),
    texto: 'incluir un número'
  }
];

export function validarContrasena(valor) {
  const pendientes = REQUISITOS
    .filter((requisito) => !requisito.validar(valor))
    .map((requisito) => requisito.texto);

  if (pendientes.length === 0) return '';
  return 'La contraseña debe ' + pendientes.join(', ') + '.';
}
