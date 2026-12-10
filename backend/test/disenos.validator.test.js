import test from 'node:test';
import assert from 'node:assert/strict';
import { validarDiseno, convertirPrecio, validarId } from '../src/validators/disenos.validator.js';

const valido = { nombre: 'Aurora', estilo: 'Urbano', colores: 'Blanco y verde', precioBase: 180000 };

test('acepta un diseño válido y usa estado activo por defecto', () => {
  const { errores, datos } = validarDiseno(valido);
  assert.deepEqual(errores, {});
  assert.equal(datos.estado, 'activo');
  assert.equal(datos.precioBase, 180000);
});

test('acepta el precio como texto numérico', () => {
  assert.equal(validarDiseno({ ...valido, precioBase: '99.5' }).datos.precioBase, 99.5);
});

for (const precio of [0, -5, '0', '-1', '', null, undefined, true, '1e3', 'abc', NaN, Infinity, [], {}]) {
  test(`rechaza precioBase inválido: ${JSON.stringify(precio) ?? String(precio)}`, () => {
    const { errores } = validarDiseno({ ...valido, precioBase: precio });
    assert.ok(errores.precioBase, 'debe reportar error en precioBase');
  });
}

test('exige nombre, estilo y colores', () => {
  const { errores } = validarDiseno({ precioBase: 10, nombre: '  ', estilo: '', colores: 5 });
  assert.ok(errores.nombre && errores.estilo && errores.colores);
});

test('respeta los largos máximos', () => {
  const { errores } = validarDiseno({ ...valido, nombre: 'a'.repeat(101) });
  assert.ok(errores.nombre);
});

test('rechaza estados desconocidos', () => {
  assert.ok(validarDiseno({ ...valido, estado: 'archivado' }).errores.estado);
});

test('convertirPrecio y validarId', () => {
  assert.ok(Number.isNaN(convertirPrecio(true)));
  assert.equal(validarId('3'), 3);
  assert.equal(validarId('0'), null);
  assert.equal(validarId('abc'), null);
  assert.equal(validarId('1.5'), null);
});
