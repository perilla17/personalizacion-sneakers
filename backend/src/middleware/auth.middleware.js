import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    })
  : null;

export async function requireAuth(req, res, next) {
  if (process.env.NODE_ENV === 'test' && process.env.AUTH_TEST_BYPASS === 'true') {
    req.user = { id: 'usuario-de-prueba', app_metadata: { role: process.env.AUTH_TEST_ROLE || 'admin' } };
    return next();
  }

  const header = req.get('authorization') || '';
  const coincidencia = header.match(/^Bearer\s+(.+)$/i);
  if (!coincidencia) {
    return res.status(401).json({ mensaje: 'Debes iniciar sesión para usar este recurso.' });
  }

  if (!supabase) {
    return res.status(503).json({
      mensaje: 'La autenticación no está configurada. Revisa las variables de Supabase del servidor.'
    });
  }

  try {
    const { data, error } = await supabase.auth.getUser(coincidencia[1].trim());
    if (error || !data?.user) {
      const estado = Number(error?.status);
      if (estado >= 500) {
        return res.status(503).json({ mensaje: 'El servicio de autenticación no está disponible.' });
      }
      return res.status(401).json({ mensaje: 'La sesión no es válida o ha expirado.' });
    }

    req.user = data.user;
    return next();
  } catch {
    return res.status(503).json({ mensaje: 'No fue posible verificar la sesión con Supabase.' });
  }
}

// Una cuenta es administradora solo si Supabase le asignó el rol admin.
// Cualquier otra cuenta autenticada se trata como "usuario": puede ver los
// diseños activos y registrar pedidos propios, pero no gestionar diseños.
export function esAdmin(user) {
  const roles = user?.app_metadata?.roles;
  return user?.app_metadata?.role === 'admin' || (Array.isArray(roles) && roles.includes('admin'));
}

export function requireRole(role) {
  return (req, res, next) => {
    const roles = req.user?.app_metadata?.roles;
    const rol = req.user?.app_metadata?.role;
    const permitido = rol === role || (Array.isArray(roles) && roles.includes(role));

    if (!permitido) {
      return res.status(403).json({ mensaje: 'Tu cuenta no tiene permiso de administrador para esta operación.' });
    }
    return next();
  };
}
