import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.AUTH_TEST_BYPASS = 'true';
process.env.DB_PATH = ':memory:';

let servidor;
let base;

before(async () => {
  const { default: app } = await import('../app.js');
  servidor = app.listen(0, '127.0.0.1');
  await new Promise((listo) => servidor.once('listening', listo));
  base = `http://127.0.0.1:${servidor.address().port}/api`;
});

after(() => servidor?.close());

async function llamar(ruta, metodo = 'GET', cuerpo, rol = 'admin') {
  process.env.AUTH_TEST_ROLE = rol;
  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)
  });
  return { estado: respuesta.status, datos: await respuesta.json() };
}

const diseno = (extra = {}) => ({ nombre: 'Aurora', estilo: 'Urbano', colores: 'Blanco y verde', precioBase: 180000, ...extra });
const pedido = (disenoId, extra = {}) => ({ cliente: 'Camila', disenoId, talla: '38', fecha: '2026-12-07', ...extra });

test('un usuario no puede crear, editar ni eliminar diseños', async () => {
  const creado = await llamar('/disenos', 'POST', diseno());
  assert.equal(creado.estado, 201);
  const id = creado.datos.diseno.id;

  assert.equal((await llamar('/disenos', 'POST', diseno(), 'usuario')).estado, 403);
  assert.equal((await llamar(`/disenos/${id}`, 'PUT', diseno({ nombre: 'Otro' }), 'usuario')).estado, 403);
  assert.equal((await llamar(`/disenos/${id}`, 'DELETE', undefined, 'usuario')).estado, 403);
});

test('un usuario solo ve diseños activos', async () => {
  const oculto = await llamar('/disenos', 'POST', diseno({ nombre: 'Oculto', estado: 'inactivo' }));
  const id = oculto.datos.diseno.id;

  const lista = await llamar('/disenos?incluirInactivos=true', 'GET', undefined, 'usuario');
  assert.equal(lista.estado, 200);
  assert.ok(!lista.datos.some((d) => d.id === id));
  assert.equal((await llamar(`/disenos/${id}`, 'GET', undefined, 'usuario')).estado, 404);
});

test('un usuario crea pedidos siempre en estado pendiente', async () => {
  const { datos: d } = await llamar('/disenos', 'POST', diseno({ nombre: 'Para pedir' }));
  const resultado = await llamar('/pedidos', 'POST', pedido(d.diseno.id, { estado: 'completado' }), 'usuario');
  assert.equal(resultado.estado, 201);
  assert.equal(resultado.datos.pedido.estado, 'pendiente');
});

test('un usuario no puede editar ni eliminar pedidos', async () => {
  const { datos: d } = await llamar('/disenos', 'POST', diseno({ nombre: 'Sin editar' }));
  const { datos: p } = await llamar('/pedidos', 'POST', pedido(d.diseno.id), 'usuario');
  const id = p.pedido.id;

  assert.equal((await llamar(`/pedidos/${id}`, 'PUT', pedido(d.diseno.id), 'usuario')).estado, 403);
  assert.equal((await llamar(`/pedidos/${id}`, 'DELETE', undefined, 'usuario')).estado, 403);
});

test('un usuario solo ve sus propios pedidos y el admin ve todos', async () => {
  const { datos: d } = await llamar('/disenos', 'POST', diseno({ nombre: 'Visibilidad' }));
  const delAdmin = await llamar('/pedidos', 'POST', pedido(d.diseno.id, { cliente: 'Pedido del admin' }));
  assert.equal(delAdmin.estado, 201);

  // El bypass de pruebas usa el mismo id para todas las cuentas, por eso se
  // inserta además un pedido de otra cuenta directamente en la base.
  const { default: db } = await import('../config/database.js');
  db.prepare(
    "INSERT INTO pedidos (cliente, diseno_id, talla, fecha, estado, usuario_id) VALUES ('Ajeno', ?, '40', '2026-12-08', 'pendiente', 'otra-cuenta')"
  ).run(d.diseno.id);

  const propios = await llamar('/pedidos', 'GET', undefined, 'usuario');
  assert.equal(propios.estado, 200);
  assert.ok(propios.datos.every((p) => p.usuarioId === 'usuario-de-prueba'));
  assert.ok(!propios.datos.some((p) => p.cliente === 'Ajeno'));

  const todos = await llamar('/pedidos');
  assert.ok(todos.datos.some((p) => p.cliente === 'Ajeno'));

  const ajeno = todos.datos.find((p) => p.cliente === 'Ajeno');
  assert.equal((await llamar(`/pedidos/${ajeno.id}`, 'GET', undefined, 'usuario')).estado, 404);
});
