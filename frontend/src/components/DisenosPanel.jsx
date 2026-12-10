import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { actualizarDiseno, consultarDisenos, crearDiseno, eliminarDiseno } from '../services/api.js';

const disenoVacio = { nombre: '', estilo: '', colores: '', precioBase: '', estado: 'activo' };
const filtros = [['todos', 'Todos'], ['activo', 'Activos'], ['inactivo', 'Inactivos']];

function validarLocal(diseno) {
  const errores = {};
  if (!diseno.nombre.trim()) errores.nombre = 'El nombre es obligatorio.';
  if (!diseno.estilo.trim()) errores.estilo = 'El estilo es obligatorio.';
  if (!diseno.colores.trim()) errores.colores = 'Los colores son obligatorios.';
  const precio = Number(diseno.precioBase);
  if (diseno.precioBase === '' || !Number.isFinite(precio) || precio <= 0) {
    errores.precioBase = 'El precio base debe ser mayor que cero.';
  }
  return errores;
}

const formatoPrecio = (valor) =>
  Number(valor).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

function DisenosPanel({ onCambio }) {
  const [disenos, setDisenos] = useState([]);
  const [filtro, setFiltro] = useState('todos');
  const [diseno, setDiseno] = useState(disenoVacio);
  const [editando, setEditando] = useState(null);
  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setDisenos(await consultarDisenos(true));
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const visibles = useMemo(
    () => (filtro === 'todos' ? disenos : disenos.filter((item) => item.estado === filtro)),
    [disenos, filtro]
  );
  const activos = disenos.filter((item) => item.estado === 'activo').length;

  async function refrescar() {
    await cargar();
    onCambio?.();
  }

  function cambiarCampo(event) {
    const { name, value } = event.target;
    setDiseno((actual) => ({ ...actual, [name]: value }));
    if (errores[name]) setErrores((actual) => ({ ...actual, [name]: undefined }));
  }

  function limpiarFormulario() {
    setEditando(null);
    setDiseno(disenoVacio);
    setErrores({});
  }

  function empezarEdicion(item) {
    setEditando(item.id);
    setDiseno({
      nombre: item.nombre,
      estilo: item.estilo,
      colores: item.colores,
      precioBase: String(item.precioBase),
      estado: item.estado
    });
    setErrores({});
    setMensaje(null);
    document.getElementById('formulario-diseno')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function guardar(event) {
    event.preventDefault();
    setMensaje(null);
    const erroresLocales = validarLocal(diseno);
    if (Object.keys(erroresLocales).length) {
      setErrores(erroresLocales);
      setMensaje({ tipo: 'error', texto: 'Revisa los campos marcados antes de guardar.' });
      return;
    }

    setGuardando(true);
    try {
      const cuerpo = { ...diseno, precioBase: Number(diseno.precioBase) };
      const resultado = editando ? await actualizarDiseno(editando, cuerpo) : await crearDiseno(cuerpo);
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      limpiarFormulario();
      await refrescar();
    } catch (error) {
      setErrores(error.errores ?? {});
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      setGuardando(false);
    }
  }

  async function marcarInactivo(item) {
    setMensaje(null);
    try {
      await actualizarDiseno(item.id, {
        nombre: item.nombre, estilo: item.estilo, colores: item.colores,
        precioBase: Number(item.precioBase), estado: 'inactivo'
      });
      setMensaje({ tipo: 'exito', texto: `El diseño “${item.nombre}” quedó inactivo y se conserva su historial.` });
      await refrescar();
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
    }
  }

  async function borrar(item) {
    const aviso = item.pedidosAsociados > 0
      ? `“${item.nombre}” tiene ${item.pedidosAsociados} pedido(s) asociado(s) y no se podrá eliminar. ¿Intentarlo de todas formas?`
      : `¿Eliminar el diseño “${item.nombre}”? Esta acción no se puede deshacer.`;
    if (!window.confirm(aviso)) return;

    setMensaje(null);
    try {
      const resultado = await eliminarDiseno(item.id);
      setMensaje({ tipo: 'exito', texto: resultado.mensaje });
      if (editando === item.id) limpiarFormulario();
      await refrescar();
    } catch (error) {
      setMensaje({
        tipo: 'error',
        texto: error.message,
        accion: error.estado === 409 && item.estado === 'activo'
          ? { texto: 'Marcar como inactivo', ejecutar: () => marcarInactivo(item) }
          : null
      });
    }
  }

  return (
    <section className="panel-lista panel-disenos" id="disenos">
      <div className="encabezado-seccion">
        <div><span className="etiqueta">CATÁLOGO</span><h2>Diseños</h2></div>
        <div className="filtros-disenos" role="group" aria-label="Filtrar diseños por estado">
          {filtros.map(([valor, etiqueta]) => (
            <button key={valor} type="button" className={`filtro ${filtro === valor ? 'filtro-activo' : ''}`}
              aria-pressed={filtro === valor} onClick={() => setFiltro(valor)}>{etiqueta}</button>
          ))}
          <span className="contador">{activos} activos de {disenos.length}</span>
        </div>
      </div>

      {mensaje && (
        <div className={`aviso aviso-${mensaje.tipo} aviso-diseno`} role={mensaje.tipo === 'error' ? 'alert' : 'status'}>
          <span>{mensaje.texto}</span>
          {mensaje.accion && <button type="button" className="boton boton-secundario" onClick={mensaje.accion.ejecutar}>{mensaje.accion.texto}</button>}
        </div>
      )}

      {cargando ? <div className="estado-vacio estado-vacio-compacto">Cargando diseños…</div>
        : disenos.length === 0 ? (
          <div className="estado-vacio estado-vacio-compacto">
            <span className="vacio-icono">✦</span>
            <h3>Agrega tu primer diseño</h3>
            <p>Los diseños activos aparecerán en el selector del formulario de pedidos.</p>
          </div>
        ) : visibles.length === 0 ? (
          <div className="estado-vacio estado-vacio-compacto"><p>No hay diseños con ese estado.</p></div>
        ) : (
          <div className="tabla-contenedor">
            <table>
              <thead><tr><th>DISEÑO</th><th>COLORES</th><th>PRECIO BASE</th><th>PEDIDOS</th><th>ESTADO</th><th><span className="solo-lector">Acciones</span></th></tr></thead>
              <tbody>{visibles.map((item) => (
                <tr key={item.id}>
                  <td><span className="cliente-nombre">{item.nombre}</span><span className="cliente-id">{item.estilo}</span></td>
                  <td>{item.colores}</td>
                  <td>{formatoPrecio(item.precioBase)}</td>
                  <td>{item.pedidosAsociados}</td>
                  <td><span className={`estado-pedido ${item.estado === 'activo' ? 'estado-completado' : 'estado-cancelado'}`}><span />{item.estado === 'activo' ? 'Activo' : 'Inactivo'}</span></td>
                  <td><div className="acciones">
                    <button type="button" className="boton-icono" onClick={() => empezarEdicion(item)} aria-label={`Editar diseño ${item.nombre}`} title="Editar">✎</button>
                    <button type="button" className="boton-icono boton-eliminar" onClick={() => borrar(item)} aria-label={`Eliminar diseño ${item.nombre}`} title="Eliminar">⌫</button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}

      <div className="formulario-diseno" id="formulario-diseno">
        <div className="encabezado-formulario-diseno">
          <div><span className="etiqueta">{editando ? 'ACTUALIZAR' : 'NUEVO DISEÑO'}</span><h3>{editando ? 'Editar diseño' : 'Registrar diseño'}</h3></div>
          <span className="nota-selector">Los diseños activos aparecen en el selector de pedidos.</span>
        </div>
        <form className="formulario" onSubmit={guardar} noValidate>
          <label>Nombre del diseño<input name="nombre" value={diseno.nombre} onChange={cambiarCampo} placeholder="Ej. Aurora" maxLength="100" aria-invalid={Boolean(errores.nombre)} />{errores.nombre && <span className="error-campo">{errores.nombre}</span>}</label>
          <label>Estilo<input name="estilo" value={diseno.estilo} onChange={cambiarCampo} placeholder="Ej. Urbano" maxLength="80" aria-invalid={Boolean(errores.estilo)} />{errores.estilo && <span className="error-campo">{errores.estilo}</span>}</label>
          <label>Colores<input name="colores" value={diseno.colores} onChange={cambiarCampo} placeholder="Ej. Blanco y verde" maxLength="120" aria-invalid={Boolean(errores.colores)} />{errores.colores && <span className="error-campo">{errores.colores}</span>}</label>
          <label>Precio base (COP)<input type="number" name="precioBase" value={diseno.precioBase} onChange={cambiarCampo} placeholder="Ej. 180000" min="1" step="1000" aria-invalid={Boolean(errores.precioBase)} />{errores.precioBase && <span className="error-campo">{errores.precioBase}</span>}</label>
          <label>Disponibilidad<select name="estado" value={diseno.estado} onChange={cambiarCampo}><option value="activo">Activo · disponible para pedidos</option><option value="inactivo">Inactivo</option></select></label>
          <div className="acciones-formulario">
            {editando && <button type="button" className="boton boton-secundario" onClick={limpiarFormulario}>Cancelar edición</button>}
            <button type="submit" className="boton boton-principal" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar diseño' : 'Agregar diseño'}</button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default DisenosPanel;
