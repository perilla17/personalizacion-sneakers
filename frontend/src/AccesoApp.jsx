import React, { useEffect, useState } from 'react';
import App from './App.jsx';
import { clienteSupabase, supabaseConfigurado } from './services/supabase.js';

function PantallaAcceso({ requiereConfiguracion = false }) {
  const [modo, setModo] = useState('ingresar');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  async function enviarFormulario(event) {
    event.preventDefault();
    setMensaje('');
    setCargando(true);

    try {
      if (modo === 'registro') {
        const { data, error } = await clienteSupabase.auth.signUp({
          email: correo.trim(),
          password: contrasena
        });
        if (error) throw error;
        setMensaje(data.session
          ? 'Cuenta creada. Solicita a la persona administradora que habilite el rol de administrador.'
          : 'Cuenta creada. Revisa tu correo para confirmar la dirección y luego solicita el rol de administrador.');
      } else {
        const { error } = await clienteSupabase.auth.signInWithPassword({
          email: correo.trim(),
          password: contrasena
        });
        if (error) throw error;
      }
    } catch (error) {
      setMensaje(error.message || 'No se pudo completar el acceso.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="acceso-pagina">
      <section className="acceso-panel">
        <a className="marca acceso-marca" href="#inicio" aria-label="NoeKicks">
          <span className="marca-icono" aria-hidden="true">N</span>
          <span>Noe<span className="marca-suave">Kicks</span></span>
        </a>
        <span className="etiqueta">SNEAKER CUSTOM LAB</span>
        <h1>{requiereConfiguracion ? 'Configura el acceso' : modo === 'ingresar' ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}</h1>
        <p className="acceso-descripcion">
          {requiereConfiguracion
            ? 'Para habilitar el inicio de sesión, configura las variables de Supabase en frontend/.env y en backend/.env.'
            : 'Ingresa para administrar los diseños y pedidos de personalización.'}
        </p>

        {requiereConfiguracion ? (
          <div className="acceso-ayuda" role="status">
            Copia VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en frontend/.env. Usa las credenciales correspondientes en backend/.env y reinicia npm run dev.
          </div>
        ) : (
          <form className="acceso-formulario" onSubmit={enviarFormulario}>
            <label>Correo electrónico
              <input type="email" autoComplete="email" value={correo} onChange={(event) => setCorreo(event.target.value)} placeholder="tu@correo.com" required />
            </label>
            <label>Contraseña
              <input type="password" autoComplete={modo === 'ingresar' ? 'current-password' : 'new-password'} value={contrasena} onChange={(event) => setContrasena(event.target.value)} minLength="8" placeholder="Mínimo 8 caracteres" required />
            </label>
            {mensaje && <p className="acceso-mensaje" role="alert">{mensaje}</p>}
            <button className="boton boton-principal acceso-submit" type="submit" disabled={cargando}>
              {cargando ? 'Procesando…' : modo === 'ingresar' ? 'Iniciar sesión' : 'Crear cuenta'}
            </button>
            <button className="acceso-cambiar" type="button" onClick={() => { setModo(modo === 'ingresar' ? 'registro' : 'ingresar'); setMensaje(''); }}>
              {modo === 'ingresar' ? '¿Aún no tienes cuenta? Regístrate' : 'Ya tengo una cuenta'}
            </button>
          </form>
        )}
        <p className="acceso-pie">Acceso protegido · NoeKicks</p>
      </section>
    </main>
  );
}

export default function AccesoApp() {
  const [session, setSession] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!supabaseConfigurado) {
      setCargando(false);
      return undefined;
    }

    let activo = true;
    clienteSupabase.auth.getSession().then(({ data }) => {
      if (activo) {
        setSession(data.session);
        setCargando(false);
      }
    }).catch(() => {
      if (activo) setCargando(false);
    });

    const { data } = clienteSupabase.auth.onAuthStateChange((_evento, nuevaSession) => {
      setSession(nuevaSession);
      setCargando(false);
    });

    return () => {
      activo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function cerrarSesion() {
    await clienteSupabase.auth.signOut();
    setSession(null);
  }

  if (!supabaseConfigurado) return <PantallaAcceso requiereConfiguracion />;
  if (cargando) {
    return <main className="acceso-pagina"><p className="acceso-cargando" role="status">Comprobando sesión segura…</p></main>;
  }
  if (!session) return <PantallaAcceso />;

  const roles = session.user?.app_metadata?.roles;
  const esAdmin = session.user?.app_metadata?.role === 'admin'
    || (Array.isArray(roles) && roles.includes('admin'));

  if (!esAdmin) {
    return (
      <main className="acceso-pagina">
        <section className="acceso-panel">
          <a className="marca acceso-marca" href="#inicio" aria-label="NoeKicks"><span className="marca-icono">N</span><span>Noe<span className="marca-suave">Kicks</span></span></a>
          <span className="etiqueta">ACCESO RESTRINGIDO</span>
          <h1>Tu cuenta aún no tiene permisos</h1>
          <p className="acceso-descripcion">Iniciaste sesión como {session.user?.email}. Pide a la persona responsable del proyecto que asigne el rol admin en Supabase.</p>
          <button className="boton boton-principal acceso-submit" type="button" onClick={cerrarSesion}>Cerrar sesión</button>
        </section>
      </main>
    );
  }

  return <App session={session} onCerrarSesion={cerrarSesion} />;
}
