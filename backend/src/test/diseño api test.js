import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.AUTH_TEST_BYPASS = 'true';
process.env.DB_PATH = ':memory:';

let servidor;
let base;

before(async () => {
  const { default: app } = await import('../src/app.js');
  servidor = app.listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://127.0.0.1:${servidor.address().port}/api`;
});

after(() => servidor?.close());

async function llamar(ruta, metodo = 'GET', cuerpo) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)
  });
  return { estado: respuesta.status, datos: await respuesta.json() };
}

const nuevo = (extra = {}) => ({ nombre: 'Aurora', estilo: 'Urbano', colores: 'Blanco y verde', precioBase: 180000, ...extra });

test('POST /disenos crea un diseño activo', async () => {
  const { estado, datos } = await llamar('/disenos', 'POST', nuevo());
  assert.equal(estado, 201);
  assert.equal(datos.diseno.estado, 'activo');
  assert.equal(datos.diseno.precioBase, 180000);
  assert.equal(datos.diseno.pedidosAsociados, 0);
});

test('POST /disenos rechaza precio cero o negativo con 400', async () => {
  for (const precioBase of [0, -10]) {
    const { estado, datos } = await llamar('/disenos', 'POST', nuevo({ precioBase }));
    assert.equal(estado, 400);
    assert.ok(datos.errores.precioBase);
  }
});

test('GET /disenos oculta inactivos salvo incluirInactivos=true', async () => {
  const { datos: creado } = await llamar('/disenos', 'POST', nuevo({ nombre: 'Oculto', estado: 'inactivo' }));
  const activos = await llamar('/disenos');
  const todos = await llamar('/disenos?incluirInactivos=true');
  assert.ok(!activos.datos.some((d) => d.id === creado.diseno.id));
  assert.ok(todos.datos.some((d) => d.id === creado.diseno.id));
});

test('GET /disenos/:id devuelve 404 si no existe y 400 si el id es inválido', async () => {
  assert.equal((await llamar('/disenos/99999')).estado, 404);
  assert.equal((await llamar('/disenos/abc')).estado, 400);
});

test('PUT /disenos/:id actualiza y valida el precio', async () => {
  const { datos: creado } = await llamar('/disenos', 'POST', nuevo({ nombre: 'Editable' }));
  const id = creado.diseno.id;
  const ok = await llamar(`/disenos/${id}`, 'PUT', nuevo({ nombre: 'Editado', precioBase: 200000 }));
  assert.equal(ok.estado, 200);
  assert.equal(ok.datos.diseno.nombre, 'Editado');
  const malo = await llamar(`/disenos/${id}`, 'PUT', nuevo({ precioBase: 0 }));
  assert.equal(malo.estado, 400);
  assert.equal((await llamar('/disenos/99999', 'PUT', nuevo())).estado, 404);
});

test('DELETE elimina un diseño sin pedidos', async () => {
  const { datos: creado } = await llamar('/disenos', 'POST', nuevo({ nombre: 'Borrable' }));
  const id = creado.diseno.id;
  assert.equal((await llamar(`/disenos/${id}`, 'DELETE')).estado, 200);
  assert.equal((await llamar(`/disenos/${id}`)).estado, 404);
  assert.equal((await llamar(`/disenos/${id}`, 'DELETE')).estado, 404);
});

test('DELETE responde 409 si el diseño tiene pedidos; se conserva y puede inactivarse', async () => {
  const { datos: creado } = await llamar('/disenos', 'POST', nuevo({ nombre: 'Con historial' }));
  const id = creado.diseno.id;
  const pedido = await llamar('/pedidos', 'POST', { cliente: 'Camila', disenoId: id, talla: '38', fecha: '2026-12-07' });
  assert.equal(pedido.estado, 201);

  const borrado = await llamar(`/disenos/${id}`, 'DELETE');
  assert.equal(borrado.estado, 409);
  assert.equal(borrado.datos.pedidosAsociados, 1);
  assert.equal((await llamar(`/disenos/${id}`)).estado, 200);

  const inactivo = await llamar(`/disenos/${id}`, 'PUT', nuevo({ nombre: 'Con historial', estado: 'inactivo' }));
  assert.equal(inactivo.estado, 200);
  assert.equal(inactivo.datos.diseno.estado, 'inactivo');
});

test('un diseño inactivo no admite pedidos nuevos', async () => {
  const { datos: creado } = await llamar('/disenos', 'POST', nuevo({ nombre: 'Inactivo', estado: 'inactivo' }));
  const { estado, datos } = await llamar('/pedidos', 'POST', { cliente: 'Luis', disenoId: creado.diseno.id, talla: '40', fecha: '2026-12-07' });
  assert.equal(estado, 400);
  assert.equal(datos.mensaje, 'No se puede pedir un diseño inactivo.');
});
