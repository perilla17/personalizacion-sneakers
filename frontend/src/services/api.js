const API_URL = import.meta.env.VITE_API_URL || '/api';

export async function consultarEstadoApi() {
  const respuesta = await fetch(`${API_URL}/health`);

  if (!respuesta.ok) {
    throw new Error(`La API respondió con el estado ${respuesta.status}.`);
  }

  return respuesta.json();
}
