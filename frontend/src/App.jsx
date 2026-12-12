import React, { useCallback, useEffect, useState } from 'react';
import {
  consultarDisenos, consultarEstadoApi, consultarPedidos,
  crearPedido, actualizarPedido, eliminarPedido,
  crearDiseno, actualizarDiseno, eliminarDiseno
} from './services/api.js';

const pedidoVacio = { cliente: '', disenoId: '', talla: '', fecha: '', estado: 'pendiente' };
const disenoVacio = { nombre: '', estilo: '', colores: '', precioBase: '', estado: 'activo' };
const estados = [
  ['pendiente', 'Pendiente'],
  ['en_proceso', 'En proceso'],
  ['completado', 'Completado'],
  ['cancelado', 'Cancelado']
];

function App({ session, esAdmin = false, onCerrarSesion }) {
  const [pedidos, setPedidos] = useState([]);
  const [disenos, setDisenos] = useState([]);
  const [todosDisenos, setTodosDisenos] = useState([]);
  const [pedido, setPedido] = useState(pedidoVacio);
  const [diseno, setDiseno] = useState(disenoVacio);
  const [pedidoEditando, setPedidoEditando] = useState(null);
  const [disenoEditando, setDisenoEditando] = useState(null);
  const [estadoApi, setEstadoApi] = useState('consultando');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const [listaPedidos, listaDisenos, listaTodosDisenos] = await Promise.all([
        consultarPedidos(),
        consultarDisenos(),
        esAdmin ? consultarDisenos(true) : Promise.resolve([])
      ]);
      setPedidos(listaPedidos);
      setDisenos(listaDisenos);
      setTodosDisenos(listaTodosDisenos);
      setEstadoApi('conectada');
    } catch (error) {
      setEstadoApi('desconectada');
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setCargando(false);
    }
  }, [esAdmin]);

  useEffect(() => {
    let activo = true;
    consultarEstadoApi()
      .then(() => {
        if (activo) cargarDatos();
      })
      .catch((error) => {
        if (activo) {
          setEstadoApi('desconectada');
          setMensaje({ tipo: 'error', texto: error.message });
          setCargando(false);
        }
      });
    return () => { activo = false; };
  }, [cargarDatos]);

  function cambiarCampo(event) {
    setPedido((actual) => ({ ...actual, [event.target.name]: event.target.value }));
  }

  function cambiarCampoDiseno(event) {
    setDiseno((actual) => ({ ...actual, [event.target.name]: event.target.value }));
  }

  function editarPedido(item) {
    setPedidoEditando(item.id);
    setPedido({
      cliente: item.cliente,
      disenoId: String(item.disenoId),
      talla: item.talla,
      fecha: item.fecha,
      estado: item.estado
    });
    setMensaje(null);
    document.getElementById('formulario-pedido')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function cancelarEdicion() {
    setPedidoEditando(null);
    setPedido(pedidoVacio);
    setMensaje(null);
  }

  async function guardarPedido(event) {
    event.preventDefault();
    setGuardando(true);
    setMensaje(null);
    try {
      const resultado = pedidoEditando && esAdmin
        ? await actualizarPedido(pedidoEditando, pedido)
        : await crearPedido(esAdmin ? pedido : { ...pedido, estado: 'pendiente' });
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      cancelarFormularioSinLimpiarMensaje();
      await cargarDatos();
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setGuardando(false);
    }
  }

  function cancelarFormularioSinLimpiarMensaje() {
    setPedidoEditando(null);
    setPedido(pedidoVacio);
  }

  async function borrarPedido(item) {
    if (!window.confirm(`¿Eliminar el pedido de ${item.cliente}? Esta acción no se puede deshacer.`)) return;
    setMensaje(null);
    try {
      const resultado = await eliminarPedido(item.id);
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      if (pedidoEditando === item.id) cancelarFormularioSinLimpiarMensaje();
      await cargarDatos();
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    }
  }

  function editarDiseno(item) {
    setDisenoEditando(item.id);
    setDiseno({
      nombre: item.nombre,
      estilo: item.estilo,
      colores: item.colores,
      precioBase: String(item.precioBase),
      estado: item.estado
    });
    setMensaje(null);
    document.getElementById('formulario-diseno')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function cancelarEdicionDiseno() {
    setDisenoEditando(null);
    setDiseno(disenoVacio);
  }

  async function guardarDiseno(event) {
    event.preventDefault();
    setGuardando(true);
    setMensaje(null);
    try {
      const resultado = disenoEditando
        ? await actualizarDiseno(disenoEditando, { ...diseno, precioBase: Number(diseno.precioBase) })
        : await crearDiseno({ ...diseno, precioBase: Number(diseno.precioBase) });
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      cancelarEdicionDiseno();
      await cargarDatos();
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setGuardando(false);
    }
  }

  async function borrarDiseno(item) {
    if (!window.confirm(`¿Eliminar el diseño “${item.nombre}”?`)) return;
    setMensaje(null);
    try {
      const resultado = await eliminarDiseno(item.id);
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      if (disenoEditando === item.id) cancelarEdicionDiseno();
      await cargarDatos();
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    }
  }

  const disenosVisibles = esAdmin ? todosDisenos : disenos;

  return (
    <main className="pagina">
      <header className="barra-superior">
        <a className="marca" href="#inicio" aria-label="Inicio de NoeKicks">
          <span className="marca-icono" aria-hidden="true">N</span>
          <span>Noe<span className="marca-suave">Kicks</span></span>
        </a>
        <nav aria-label="Navegación principal">
          <a href="#pedidos" className="nav-activo">Pedidos</a>
          <a href="#disenos">{esAdmin ? 'Diseños' : 'Catálogo'}</a>
        </nav>
        <span className={`conexion conexion-${estadoApi}`} role="status">
          <span className="estado-punto" />{estadoApi === 'conectada' ? 'Conectado' : estadoApi === 'consultando' ? 'Conectando' : 'Sin conexión'}
        </span>
        <div className="sesion-usuario">
          <span title={session?.user?.email}>{session?.user?.email || (esAdmin ? 'Administrador' : 'Usuario')} · {esAdmin ? 'Administrador' : 'Usuario'}</span>
          <button type="button" onClick={onCerrarSesion}>Cerrar sesión</button>
        </div>
      </header>

      <section className="hero" id="inicio">
        <div>
          <span className="etiqueta">NOEKICKS · CUSTOM SNEAKERS</span>
          <h1>Tu próximo par empieza aquí</h1>
          <p>{esAdmin ? 'Gestiona pedidos y diseños personalizados en un solo espacio.' : 'Elige un diseño del catálogo y registra tu pedido personalizado.'}</p>
        </div>
        <a className="boton boton-principal" href="#formulario-pedido" onClick={() => cancelarEdicion()}>
          <span aria-hidden="true">＋</span> Registrar pedido
        </a>
      </section>

      <section className="resumen" aria-label="Resumen de pedidos">
        <article className="tarjeta-resumen">
          <span className="resumen-icono">▤</span>
          <div><span className="resumen-titulo">Total de pedidos</span><strong>{pedidos.length}</strong></div>
        </article>
        <article className="tarjeta-resumen">
          <span className="resumen-icono resumen-icono-verde">◷</span>
          <div><span className="resumen-titulo">Pendientes</span><strong>{pedidos.filter((item) => item.estado === 'pendiente').length}</strong></div>
        </article>
        <article className="tarjeta-resumen">
          <span className="resumen-icono resumen-icono-morado">✦</span>
          <div><span className="resumen-titulo">Diseños disponibles</span><strong>{disenos.length}</strong></div>
        </article>
      </section>

      {mensaje && <div className={`aviso aviso-${mensaje.tipo}`} role={mensaje.tipo === 'error' ? 'alert' : 'status'}>{mensaje.texto}</div>}

      <section className="panel-lista" id="pedidos">
        <div className="encabezado-seccion">
          <div><span className="etiqueta">SEGUIMIENTO</span><h2>{esAdmin ? 'Todos los pedidos' : 'Mis pedidos'}</h2></div>
          <span className="contador">{pedidos.length} {pedidos.length === 1 ? 'pedido' : 'pedidos'}</span>
        </div>

        {cargando ? <div className="estado-vacio">Cargando pedidos…</div> : pedidos.length === 0 ? (
          <div className="estado-vacio">
            <span className="vacio-icono">▤</span>
            <h3>Aún no hay pedidos</h3>
            <p>Cuando registres un pedido, aparecerá aquí.</p>
            <a className="boton boton-secundario" href="#formulario-pedido">Registrar el primero</a>
          </div>
        ) : (
          <div className="tabla-contenedor">
            <table>
              <thead><tr><th>CLIENTE</th><th>DISEÑO</th><th>TALLA</th><th>FECHA</th><th>ESTADO</th>{esAdmin && <th><span className="solo-lector">Acciones</span></th>}</tr></thead>
              <tbody>{pedidos.map((item) => (
                <tr key={item.id}>
                  <td><span className="cliente-nombre">{item.cliente}</span><span className="cliente-id">Pedido #{String(item.id).padStart(4, '0')}</span></td>
                  <td><span className="diseno-nombre">{item.disenoNombre}</span><span className="diseno-estilo">{item.estilo}</span></td>
                  <td>{item.talla}</td>
                  <td>{new Date(`${item.fecha}T00:00:00`).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td><span className={`estado-pedido estado-${item.estado}`}><span />{estados.find(([valor]) => valor === item.estado)?.[1] ?? item.estado}</span></td>
                  {esAdmin && <td><div className="acciones"><button type="button" className="boton-icono" onClick={() => editarPedido(item)} aria-label={`Editar pedido de ${item.cliente}`} title="Editar">✎</button><button type="button" className="boton-icono boton-eliminar" onClick={() => borrarPedido(item)} aria-label={`Eliminar pedido de ${item.cliente}`} title="Eliminar">⌫</button></div></td>}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      <section className="seccion-formulario" id="formulario-pedido">
        <div className="encabezado-seccion">
          <div><span className="etiqueta">{pedidoEditando ? 'ACTUALIZAR' : 'NUEVO REGISTRO'}</span><h2>{pedidoEditando ? 'Editar pedido' : 'Registrar pedido'}</h2></div>
        </div>
        <form className="formulario" onSubmit={guardarPedido}>
          <label>Nombre del cliente<input name="cliente" value={pedido.cliente} onChange={cambiarCampo} placeholder="Ej. Camila Rodríguez" maxLength="120" required /></label>
          <label>Diseño<select name="disenoId" value={pedido.disenoId} onChange={cambiarCampo} required disabled={disenos.length === 0}>
            <option value="">{disenos.length ? 'Selecciona un diseño disponible' : 'No hay diseños activos disponibles'}</option>
            {disenos.map((diseno) => <option key={diseno.id} value={diseno.id}>{diseno.nombre} · {diseno.estilo}</option>)}
          </select>{disenos.length === 0 && <span className="ayuda">{esAdmin ? 'Activa un diseño para poder registrar pedidos.' : 'Aún no hay diseños disponibles. Vuelve más tarde.'}</span>}</label>
          <label>Talla<input name="talla" value={pedido.talla} onChange={cambiarCampo} placeholder="Ej. 38" maxLength="20" required /></label>
          <label>Fecha del pedido<input type="date" name="fecha" value={pedido.fecha} onChange={cambiarCampo} required /></label>
          {esAdmin && <label>Estado<select name="estado" value={pedido.estado} onChange={cambiarCampo}>{estados.map(([valor, etiquetaEstado]) => <option key={valor} value={valor}>{etiquetaEstado}</option>)}</select></label>}
          <div className="acciones-formulario">
            {pedidoEditando && esAdmin && <button type="button" className="boton boton-secundario" onClick={cancelarEdicion}>Cancelar edición</button>}
            <button type="submit" className="boton boton-principal" disabled={guardando || disenos.length === 0}>{guardando ? 'Guardando…' : pedidoEditando ? 'Guardar cambios' : 'Registrar pedido'}</button>
          </div>
        </form>
      </section>

      <section className="panel-lista panel-disenos" id="disenos">
        <div className="encabezado-seccion">
          <div><span className="etiqueta">CATÁLOGO</span><h2>Diseños disponibles</h2></div>
          <span className="contador">{disenos.length} activos</span>
        </div>
        {disenosVisibles.length === 0 ? (
          <div className="estado-vacio estado-vacio-compacto">
            <span className="vacio-icono">✦</span>
            <h3>{esAdmin ? 'Agrega tu primer diseño' : 'Aún no hay diseños disponibles'}</h3>
            <p>{esAdmin ? 'Los diseños activos aparecerán en el selector del formulario de pedidos.' : 'Cuando haya diseños activos aparecerán aquí.'}</p>
          </div>
        ) : (
          <div className="tabla-contenedor">
            <table>
              <thead><tr><th>DISEÑO</th><th>COLORES</th><th>PRECIO BASE</th><th>ESTADO</th>{esAdmin && <th><span className="solo-lector">Acciones</span></th>}</tr></thead>
              <tbody>{disenosVisibles.map((item) => (
                <tr key={item.id}>
                  <td><span className="cliente-nombre">{item.nombre}</span><span className="cliente-id">{item.estilo}</span></td>
                  <td>{item.colores}</td>
                  <td>{Number(item.precioBase).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })}</td>
                  <td><span className={`estado-pedido ${item.estado === 'activo' ? 'estado-completado' : 'estado-cancelado'}`}><span />{item.estado === 'activo' ? 'Activo' : 'Inactivo'}</span></td>
                  {esAdmin && <td><div className="acciones"><button type="button" className="boton-icono" onClick={() => editarDiseno(item)} aria-label={`Editar diseño ${item.nombre}`} title="Editar">✎</button><button type="button" className="boton-icono boton-eliminar" onClick={() => borrarDiseno(item)} aria-label={`Eliminar diseño ${item.nombre}`} title="Eliminar">⌫</button></div></td>}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {esAdmin && <div className="formulario-diseno" id="formulario-diseno">
          <div className="encabezado-formulario-diseno">
            <div><span className="etiqueta">{disenoEditando ? 'ACTUALIZAR' : 'NUEVO DISEÑO'}</span><h3>{disenoEditando ? 'Editar diseño' : 'Registrar diseño'}</h3></div>
            {disenos.length > 0 && <span className="nota-selector">Los diseños activos aparecen en el selector de pedidos.</span>}
          </div>
          <form className="formulario" onSubmit={guardarDiseno}>
            <label>Nombre del diseño<input name="nombre" value={diseno.nombre} onChange={cambiarCampoDiseno} placeholder="Ej. Aurora" maxLength="100" required /></label>
            <label>Estilo<input name="estilo" value={diseno.estilo} onChange={cambiarCampoDiseno} placeholder="Ej. Urbano" maxLength="80" required /></label>
            <label>Colores<input name="colores" value={diseno.colores} onChange={cambiarCampoDiseno} placeholder="Ej. Blanco y verde" maxLength="120" required /></label>
            <label>Precio base (COP)<input type="number" name="precioBase" value={diseno.precioBase} onChange={cambiarCampoDiseno} placeholder="Ej. 180000" min="1" step="1000" required /></label>
            <label>Disponibilidad<select name="estado" value={diseno.estado} onChange={cambiarCampoDiseno}><option value="activo">Activo · disponible para pedidos</option><option value="inactivo">Inactivo</option></select></label>
            <div className="acciones-formulario">
              {disenoEditando && <button type="button" className="boton boton-secundario" onClick={cancelarEdicionDiseno}>Cancelar edición</button>}
              <button type="submit" className="boton boton-principal" disabled={guardando}>{guardando ? 'Guardando…' : disenoEditando ? 'Guardar diseño' : 'Agregar diseño'}</button>
            </div>
          </form>
        </div>}
      </section>

      <footer className="pie"><span>NOEKICKS · PERSONALIZACIÓN DE SNEAKERS</span><span>Diseños activos: {disenos.length}</span></footer>
    </main>
  );
}

export default App;
