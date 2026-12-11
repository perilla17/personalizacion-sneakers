# Recorrido manual para revisar NoeKicks

Esta guía sirve para preparar una demostración y confirmar el flujo principal desde la interfaz. No contiene credenciales reales.

## Inicio local

1. Desde la raíz, instala dependencias con npm install.
2. Completa los archivos locales backend/.env y frontend/.env.
3. Inicia cliente y servidor con npm run dev.
4. Abre la dirección local que Vite muestra en la terminal.
5. Verifica el endpoint público /api/health.

## Acceso

- Registra una cuenta y confirma el correo si se solicita.
- Inicia sesión con una cuenta que tenga app_metadata.role igual a admin.
- Cierra sesión y valida que una cuenta sin rol reciba acceso restringido.
- Solicita recuperación, abre el enlace y guarda una contraseña nueva.
- Confirma que la contraseña nueva permita iniciar sesión.

## Diseños

1. Crea un diseño con nombre, estilo, colores y precio positivo.
2. Consulta el diseño creado.
3. Edita sus datos.
4. Marca un diseño como inactivo y confirma que ya no aparece como opción para nuevos pedidos.
5. Intenta eliminar un diseño sin pedidos asociados.
6. Intenta eliminar un diseño que ya tenga pedidos; se debe conservar y mostrar una explicación.

## Pedidos

1. Crea un pedido vinculado a un diseño activo.
2. Consulta el pedido y comprueba que aparezca el nombre del diseño.
3. Actualiza datos o estado del pedido.
4. Elimina el pedido y comprueba que desaparezca de la lista.
5. Comprueba que la API rechaza fecha inválida, campos vacíos y un diseño inexistente o inactivo.

## API y documentación

- Swagger está en /api/docs.
- La colección importable de Postman está en backend/src/docs/postman-collection.json.
- Primero se obtiene un access token de Supabase; las rutas de diseños y pedidos necesitan ese token y el rol admin.
- /api/health y la documentación son públicos.
- Revisa que los archivos .env permanezcan locales y no aparezcan en los cambios de Git.
