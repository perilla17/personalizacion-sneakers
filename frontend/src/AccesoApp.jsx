import React, { useEffect, useState } from 'react';
import App from './App.jsx';
import { clienteSupabase, supabaseConfigurado } from './services/supabase.js';
import { validarContrasena } from './services/passwordPolicy.js';

const MODOS = {
  ingresar: {
    titulo: 'Bienvenido de vuelta',
    descripcion: 'Ingresa para administrar los diseños y pedidos de personalización.',
    boton: 'Iniciar sesión'
  },
  registro: {
    titulo: 'Crea tu cuenta',
    descripcion: 'Regístrate para solicitar acceso al panel de administración.',
    boton: 'Crear cuenta'
  },
  recuperar: {
    titulo: 'Recupera tu contraseña',
    descripcion: 'Te enviaremos un enlace para que puedas crear una contraseña nueva.',
    boton: 'Enviar enlace'
  },
  restablecer: {
    titulo: 'Crea una contraseña nueva',
    descripcion: 'Elige una contraseña segura para volver a entrar a NoeKicks.',
    boton: 'Guardar contraseña'
  }
};

function PantallaAcceso({
  requiereConfiguracion = false,
  modoInicial = 'ingresar',
  onPasswordUpdated
}) {
  const [modo, setModo] = useState(modoInicial);
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [contrasenaActualizada, setContrasenaActualizada] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  function cambiarModo(nuevoModo) {
    setModo(nuevoModo);
    setContrasena('');
    setConfirmacion('');
    setContrasenaActualizada(false);
    setMensaje('');
  }

  async function enviarFormulario(event) {
    event.preventDefault();
    setMensaje('');
    setCargando(true);

    try {
      if (modo === 'recuperar') {
        const { error } = await clienteSupabase.auth.resetPasswordForEmail(correo.trim(), {
          redirectTo: window.location.origin
        });
        if (error) throw error;
        setMensaje('Si el correo está registrado, recibirás un enlace para restablecer la contraseña.');
        return;
      }

      if (modo === 'registro' || modo === 'restablecer') {
        const errorPolitica = validarContrasena(contrasena);
        if (errorPolitica) {
          setMensaje(errorPolitica);
          return;
        }
        if (contrasena !== confirmacion) {
          setMensaje('Las contraseñas no coinciden.');
          return;
        }
      }

      if (modo === 'restablecer') {
        const { error } = await clienteSupabase.auth.updateUser({ password: contrasena });
        if (error) throw error;
        setContrasena('');
        setConfirmacion('');
        setContrasenaActualizada(true);
        setMensaje('Contraseña actualizada. Continúa para iniciar sesión con la nueva contraseña.');
        return;
      } else if (modo === 'registro') {
        const { data, error } = await clienteSupabase.auth.signUp({
          email: correo.trim(),
          password: contrasena
        });
        if (error) throw error;
        setMensaje(data.session
          ? 'Cuenta creada. Solicita a la persona administradora que habilite tu acceso.'
          : 'Cuenta creada. Revisa tu correo para confirmar la dirección y solicitar acceso.');
      } else {
        const { error } = await clienteSupabase.auth.signInWithPassword({
          email: correo.trim(),
          password: contrasena
        });
        if (error) throw error;
      }
    } catch (error) {
      setMensaje(error.message || 'No se pudo completar la solicitud.');
    } finally {
      setCargando(false);
    }
  }

  const contenido = MODOS[modo] || MODOS.ingresar;

  return (
    <main className="acceso-pagina">
      <section className="acceso-panel">
        <a className="marca acceso-marca" href="#inicio" aria-label="NoeKicks">
          <span className="marca-icono" aria-hidden="true">N</span>
          <span>Noe<span className="marca-suave">Kicks</span></span>
        </a>
        <span className="etiqueta">SNEAKER CUSTOM LAB</span>
        <h1>{requiereConfiguracion ? 'Configura el acceso' : contenido.titulo}</h1>
        <p className="acceso-descripcion">
          {requiereConfiguracion
            ? 'Configura Supabase en frontend/.env y backend/.env para habilitar el acceso.'
            : contenido.descripcion}
        </p>

        {requiereConfiguracion ? (
          <div className="acceso-ayuda" role="status">
            Copia VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en frontend/.env.
            Usa las credenciales del mismo proyecto en backend/.env y reinicia npm run dev.
          </div>
        ) : contrasenaActualizada ? (
          <div className="acceso-formulario">
            <p className="acceso-mensaje" role="status">{mensaje}</p>
            <button className="boton boton-principal acceso-submit" type="button" onClick={onPasswordUpdated}>
              Volver a iniciar sesión
            </button>
          </div>
        ) : (
          <form className="acceso-formulario" onSubmit={enviarFormulario}>
            {modo !== 'restablecer' && (
              <label>
                Correo electrónico
                <input
                  type="email"
                  autoComplete="email"
                  value={correo}
                  onChange={(event) => setCorreo(event.target.value)}
                  placeholder="tu@correo.com"
                  required
                />
              </label>
            )}

            {(modo === 'ingresar' || modo === 'registro' || modo === 'restablecer') && (
              <label>
                Contraseña
                <input
                  type="password"
                  autoComplete={modo === 'ingresar' ? 'current-password' : 'new-password'}
                  value={contrasena}
                  onChange={(event) => setContrasena(event.target.value)}
                  minLength="8"
                  maxLength="128"
                  placeholder="Mínimo 8 caracteres"
                  required
                />
                {(modo === 'registro' || modo === 'restablecer') && (
                  <span className="acceso-ayuda-contrasena">
                    Usa mínimo 8 caracteres, una mayúscula, una minúscula y un número.
                  </span>
                )}
              </label>
            )}

            {(modo === 'registro' || modo === 'restablecer') && (
              <label>
                Confirmar contraseña
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmacion}
                  onChange={(event) => setConfirmacion(event.target.value)}
                  minLength="8"
                  maxLength="128"
                  placeholder="Escribe la contraseña otra vez"
                  required
                />
              </label>
            )}

            {mensaje && <p className="acceso-mensaje" role="status">{mensaje}</p>}

            <button className="boton boton-principal acceso-submit" type="submit" disabled={cargando}>
              {cargando ? 'Procesando…' : contenido.boton}
            </button>

            {modo === 'ingresar' && (
              <button className="acceso-cambiar" type="button" onClick={() => cambiarModo('recuperar')}>
                ¿Olvidaste tu contraseña?
              </button>
            )}
            {modo === 'recuperar' && (
              <button className="acceso-cambiar" type="button" onClick={() => cambiarModo('ingresar')}>
                Volver a iniciar sesión
              </button>
            )}
            {(modo === 'ingresar' || modo === 'registro') && (
              <button
                className="acceso-cambiar"
                type="button"
                onClick={() => cambiarModo(modo === 'ingresar' ? 'registro' : 'ingresar')}
              >
                {modo === 'ingresar' ? '¿Aún no tienes cuenta? Regístrate' : 'Ya tengo una cuenta'}
              </button>
            )}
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
  const [modoRecuperacion, setModoRecuperacion] = useState(false);

  useEffect(() => {
    if (!supabaseConfigurado) {
      setCargando(false);
      return undefined;
    }

    let activo = true;
    const { data } = clienteSupabase.auth.onAuthStateChange((evento, nuevaSession) => {
      setSession(nuevaSession);
      setCargando(false);
      if (evento === 'PASSWORD_RECOVERY') setModoRecuperacion(true);
      if (evento === 'SIGNED_OUT') setModoRecuperacion(false);
    });

    clienteSupabase.auth.getSession().then(({ data: sesionData }) => {
      if (activo) {
        setSession(sesionData.session);
        setCargando(false);
      }
    }).catch(() => {
      if (activo) setCargando(false);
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

  async function finalizarRecuperacion() {
    await clienteSupabase.auth.signOut();
    setSession(null);
    setModoRecuperacion(false);
  }

  if (!supabaseConfigurado) return <PantallaAcceso requiereConfiguracion />;
  if (cargando) {
    return <main className="acceso-pagina"><p className="acceso-cargando" role="status">Comprobando sesión segura…</p></main>;
  }
  if (modoRecuperacion) {
    return <PantallaAcceso modoInicial="restablecer" onPasswordUpdated={finalizarRecuperacion} />;
  }
  if (!session) return <PantallaAcceso />;

  const roles = session.user?.app_metadata?.roles;
  const esAdmin = session.user?.app_metadata?.role === 'admin'
    || (Array.isArray(roles) && roles.includes('admin'));

  if (!esAdmin) {
    return (
      <main className="acceso-pagina">
        <section className="acceso-panel">
          <a className="marca acceso-marca" href="#inicio" aria-label="NoeKicks">
            <span className="marca-icono">N</span>
            <span>Noe<span className="marca-suave">Kicks</span></span>
          </a>
          <span className="etiqueta">ACCESO RESTRINGIDO</span>
          <h1>Tu cuenta aún no tiene permisos</h1>
          <p className="acceso-descripcion">
            Iniciaste sesión como {session.user?.email}. Pide a la persona responsable del proyecto que asigne el rol admin en Supabase.
          </p>
          <button className="boton boton-principal acceso-submit" type="button" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </section>
      </main>
    );
  }

  return <App session={session} onCerrarSesion={cerrarSesion} />;
}
