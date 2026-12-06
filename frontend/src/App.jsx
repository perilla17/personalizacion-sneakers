import React, { useEffect, useState } from 'react';
import { consultarEstadoApi } from './services/api.js';

function App() {
  const [estadoApi, setEstadoApi] = useState('consultando');

  useEffect(() => {
    let activo = true;

    consultarEstadoApi()
      .then(() => {
        if (activo) setEstadoApi('conectada');
      })
      .catch(() => {
        if (activo) setEstadoApi('desconectada');
      });

    return () => {
      activo = false;
    };
  }, []);

  return (
    <main className="pagina">
      <section className="panel">
        <span className="etiqueta">PROYECTO FULL-STACK</span>
        <h1>Personalización de Sneakers</h1>
        <p className="introduccion">
          Base del equipo para gestionar diseños de calzado y pedidos de personalización.
        </p>

        <div className={`estado estado-${estadoApi}`} role="status" aria-live="polite">
          <span className="estado-punto" />
          {estadoApi === 'consultando' && 'Comprobando conexión con la API…'}
          {estadoApi === 'conectada' && 'API conectada y lista para comenzar'}
          {estadoApi === 'desconectada' && 'No se pudo conectar con la API. Comprueba que el servidor esté iniciado.'}
        </div>

        <div className="modulos">
          <article className="modulo">
            <span className="numero">01</span>
            <h2>Diseños</h2>
            <p>En esta sección se desarrollará el CRUD de diseños, sus precios y su estado.</p>
          </article>
          <article className="modulo">
            <span className="numero">02</span>
            <h2>Pedidos</h2>
            <p>En esta sección se desarrollará el CRUD de pedidos relacionados con un diseño activo.</p>
          </article>
        </div>

        <p className="nota">La autenticación y las operaciones CRUD están pendientes de implementación.</p>
      </section>
    </main>
  );
}

export default App;
