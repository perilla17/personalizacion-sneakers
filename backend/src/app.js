import React, { useCallback, useEffect, useState } from 'react';
import {
  consultarDisenos, consultarEstadoApi, consultarPedidos,
  crearPedido, actualizarPedido, eliminarPedido
} from './services/api.js';
import DisenosPanel from './components/DisenosPanel.jsx';

const pedidoVacio = { cliente: '', disenoId: '', talla: '', fecha: '', estado: 'pendiente' };
const estados = [
  ['pendiente', 'Pendiente'],
  ['en_proceso', 'En proceso'],
  ['completado', 'Completado'],
  ['cancelado', 'Cancelado']
];

function App() {
  const [pedidos, setPedidos] = useState([]);
  const [disenos, setDisenos] = useState([]);
  const [pedido, setPedido] = useState(pedidoVacio);
  const [pedidoEditando, setPedidoEditando] = useState(null);
  const [estadoApi, setEstadoApi] = useState('consultando');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const [listaPedidos, listaDisenos] = await Promise.all([
        consultarPedidos(), consultarDisenos()
      ]);
      setPedidos(listaPedidos);
      setDisenos(listaDisenos);
      setEstadoApi('conectada');
    } catch (error) {
      setEstadoApi('desconectada');
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setCargando(false);
    }
  }, []);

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
      const resultado = pedidoEditando
        ? await actualizarPedido(pedidoEditando, pedido)
        : await crearPedido(pedido);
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

  return (
    <main className="pagina">
      <header className="barra-superior">
        <a className="marca" href="#inicio" aria-label="Inicio de Sneakers Studio">
          <span className="marca-icono">S</span>
          <span>Sneakers<span className="marca-suave">Studio</span></span>
        </a>
        <nav aria-label="Navegación principal">
          <a href="#pedidos" className="nav-activo">Pedidos</a>
          <a href="#disenos">Diseños</a>
        </nav>
        <span className={`conexion conexion-${estadoApi}`} role="status">
          <span className="estado-punto" />{estadoApi === 'conectada' ? 'Conectado' : estadoApi === 'consultando' ? 'Conectando' : 'Sin conexión'}
        </span>
      </header>

      <section className="hero" id="inicio">
        <div>
          <span className="etiqueta">TALLER DE PERSONALIZACIÓN</span>
          <h1>Pedidos</h1>
          <p>Organiza cada par personalizado desde el diseño hasta la entrega.</p>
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
          <div><span className="etiqueta">SEGUIMIENTO</span><h2>Todos los pedidos</h2></div>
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
              <thead><tr><th>CLIENTE</th><th>DISEÑO</th><th>TALLA</th><th>FECHA</th><th>ESTADO</th><th><span className="solo-lector">Acciones</span></th></tr></thead>
              <tbody>{pedidos.map((item) => (
                <tr key={item.id}>
                  <td><span className="cliente-nombre">{item.cliente}</span><span className="cliente-id">Pedido #{String(item.id).padStart(4, '0')}</span></td>
                  <td><span className="diseno-nombre">{item.disenoNombre}</span><span className="diseno-estilo">{item.estilo}</span></td>
                  <td>{item.talla}</td>
                  <td>{new Date(`${item.fecha}T00:00:00`).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td><span className={`estado-pedido estado-${item.estado}`}><span />{estados.find(([valor]) => valor === item.estado)?.[1] ?? item.estado}</span></td>
                  <td><div className="acciones"><button type="button" className="boton-icono" onClick={() => editarPedido(item)} aria-label={`Editar pedido de ${item.cliente}`} title="Editar">✎</button><button type="button" className="boton-icono boton-eliminar" onClick={() => borrarPedido(item)} aria-label={`Eliminar pedido de ${item.cliente}`} title="Eliminar">⌫</button></div></td>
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
          </select>{disenos.length === 0 && <span className="ayuda">Activa un diseño para poder registrar pedidos.</span>}</label>
          <label>Talla<input name="talla" value={pedido.talla} onChange={cambiarCampo} placeholder="Ej. 38" maxLength="20" required /></label>
          <label>Fecha del pedido<input type="date" name="fecha" value={pedido.fecha} onChange={cambiarCampo} required /></label>
          <label>Estado<select name="estado" value={pedido.estado} onChange={cambiarCampo}>{estados.map(([valor, etiquetaEstado]) => <option key={valor} value={valor}>{etiquetaEstado}</option>)}</select></label>
          <div className="acciones-formulario">
            {pedidoEditando && <button type="button" className="boton boton-secundario" onClick={cancelarEdicion}>Cancelar edición</button>}
            <button type="submit" className="boton boton-principal" disabled={guardando || disenos.length === 0}>{guardando ? 'Guardando…' : pedidoEditando ? 'Guardar cambios' : 'Registrar pedido'}</button>
          </div>
        </form>
      </section>

      <DisenosPanel onCambio={cargarDatos} />

      <footer className="pie"><span>PERSONALIZACIÓN DE SNEAKERS</span><span>Diseños activos disponibles: {disenos.length}</span></footer>
    </main>
  );
}

export default App;
