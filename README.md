# NoeKicks · Personalización de Sneakers

NoeKicks es una aplicación full-stack para administrar diseños de sneakers personalizados y los pedidos relacionados con ellos. El frontend usa React y Vite; la API usa Node.js y Express; los registros del taller se guardan en SQLite; Supabase Auth gestiona las cuentas y las sesiones.

## Funciones

- Inicio de sesión y registro de cuentas con Supabase.
- Recuperación y actualización de contraseña por correo.
- Dos roles: **usuario** (cualquier cuenta registrada: ve el catálogo de diseños activos y registra sus pedidos) y **admin** (gestiona diseños y pedidos).
- CRUD de diseños y pedidos.
- Validación de datos antes de acceder a la base de datos.
- Protección de las rutas de negocio con token Bearer y rol.
- Documentación OpenAPI/Swagger y colección Postman.
- Interfaz adaptable para escritorio y móvil.

## Requisitos

- Node.js 22.13 o superior.
- npm.
- Un proyecto Supabase para autenticación.

## Instalación local

> Importante: el proyecto usa Vite, por eso las variables del frontend empiezan por `VITE_`. Los nombres como `NEXT_PUBLIC_...` (de Next.js) no funcionan aquí. Las variables del backend no llevan prefijo.

Desde PowerShell, abre la carpeta raíz del repositorio y ejecuta:

~~~powershell
npm install
Copy-Item .\backend\.env.example .\backend\.env
Copy-Item .\frontend\.env.example .\frontend\.env
~~~

Edita los dos archivos .env locales. Ejemplos:

frontend/.env:

~~~env
VITE_API_URL=/api
VITE_SUPABASE_URL=https://TU-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLICABLE
~~~

backend/.env:

~~~env
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
DB_PATH=./data/sneakers.sqlite
SUPABASE_URL=https://TU-PROJECT-REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLICABLE
~~~

Los dos archivos `.env` deben estar en `frontend/.env` y `backend/.env` (no en la raíz) y sus valores no deben quedar vacíos. Obtén la URL y la clave publicable en Supabase → Project Settings → API (o API Keys), o pídelas a quien creó el proyecto. La cadena de conexión `postgresql://...` de Supabase **no se usa**: los datos del taller están en SQLite.

Usa el mismo proyecto Supabase y su clave publicable en ambos archivos. No reemplaces la clave publicable por una clave service_role. No publiques los archivos .env ni contraseñas reales.

Vite usa el puerto 5173, pero si está ocupado elige el siguiente (5174, 5175...). Si tu frontend corre en otro puerto, agrégalo a `FRONTEND_ORIGIN` (con `localhost` y `127.0.0.1`) y a las Redirect URLs de Supabase. Cierra los procesos viejos de Node para evitar que se acumulen puertos.

Si ya habías creado backend/.env antes de actualizar el repositorio, confirma que FRONTEND_ORIGIN incluya localhost y 127.0.0.1. Los archivos .env son locales y Git no los actualiza.

## Configurar Supabase

### URL de retorno de recuperación

En el Dashboard del proyecto, abre Authentication → URL Configuration y agrega a Redirect URLs los orígenes locales:

- http://127.0.0.1:5173
- http://localhost:5173
- Si Vite usa otro puerto, agrega también ese (por ejemplo 5174).

La aplicación devuelve el enlace de recuperación al origen desde el que se solicitó. Cuando despliegues la aplicación, agrega también el dominio publicado.

### Cuentas de usuario

Cualquier persona puede registrarse desde la pantalla de acceso. Su cuenta entra como **usuario**: elige un diseño activo y registra pedidos, sin necesidad de configurar nada en Supabase. Nadie puede volverse administrador desde el formulario.

### Primer usuario administrador

1. Inicia NoeKicks y registra una cuenta.
2. Confirma el correo si Supabase lo solicita.
3. En el SQL Editor de Supabase asigna el rol admin al correo autorizado:

~~~sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"role":"admin"}'::jsonb
where email = 'admin@ejemplo.com';
~~~

Verifica el correo y el rol:

~~~sql
select email, raw_app_meta_data ->> 'role' as role
from auth.users
where email = 'admin@ejemplo.com';
~~~

El resultado debe mostrar admin. Cierra sesión y vuelve a iniciar sesión para renovar la sesión. Cambia el correo de ejemplo por el correo exacto registrado. Solo la persona responsable debe asignar este rol; el formulario público no permite que alguien se convierta en administrador.

## Iniciar la aplicación

Desde la raíz:

~~~powershell
npm run dev
~~~

El comando inicia la API y el frontend. Abre la dirección que Vite indica en la terminal, normalmente http://127.0.0.1:5173.

- Estado de la API: http://localhost:3000/api/health
- Swagger/OpenAPI: http://localhost:3000/api/docs
- Base de datos SQLite: backend/data/sneakers.sqlite; se crea al iniciar el backend.

## Recuperación de contraseña

1. En la pantalla de acceso selecciona ¿Olvidaste tu contraseña?.
2. Escribe el correo registrado y solicita el enlace.
3. Abre el enlace enviado por Supabase.
4. La aplicación detecta PASSWORD_RECOVERY y solicita una contraseña nueva.
5. La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número. Confírmala y pulsa Guardar contraseña.
6. Pulsa Volver a iniciar sesión y entra con la contraseña nueva.

El mensaje de recuperación es neutral y no confirma si el correo está registrado. Si no llega el correo, revisa spam, Redirect URLs y la configuración de entrega de correos de Supabase. Para pruebas repetidas o uso publicado puede ser necesario configurar un proveedor SMTP.

## API y CRUD

Todas las rutas de diseños y pedidos requieren un token válido de Supabase. Los permisos dependen del rol y el servidor los valida en cada solicitud. El endpoint de salud y Swagger son públicos.

Roles:

- **usuario**: cualquier cuenta registrada que no tenga el rol admin. Puede consultar los diseños **activos** y registrar pedidos. Sus pedidos siempre se crean en estado `pendiente` y solo puede ver los que creó. No puede crear, editar ni eliminar diseños, ni editar o eliminar pedidos.
- **admin**: cuenta con el rol admin asignado en Supabase. Gestiona diseños y pedidos de todos los clientes.

| Método | Ruta | Acción | Rol |
|---|---|---|---|
| GET | /api/health | Comprueba el estado de la API | Público |
| GET | /api/disenos | Lista los diseños activos | usuario, admin |
| GET | /api/disenos?incluirInactivos=true | Lista diseños activos e inactivos (un usuario solo recibe los activos) | usuario, admin |
| GET | /api/disenos/:id | Consulta un diseño (un usuario no ve los inactivos) | usuario, admin |
| POST | /api/disenos | Crea un diseño | admin |
| PUT | /api/disenos/:id | Actualiza un diseño | admin |
| DELETE | /api/disenos/:id | Elimina un diseño sin pedidos relacionados | admin |
| GET | /api/pedidos | Lista pedidos (un usuario solo ve los propios) | usuario, admin |
| GET | /api/pedidos/:id | Consulta un pedido (un usuario solo los propios) | usuario, admin |
| POST | /api/pedidos | Crea un pedido (para un usuario, siempre `pendiente`) | usuario, admin |
| PUT | /api/pedidos/:id | Actualiza un pedido | admin |
| DELETE | /api/pedidos/:id | Elimina un pedido | admin |

Cada pedido guarda la cuenta que lo creó en `usuario_id`. Si ya tenías `backend/data/sneakers.sqlite` de una versión anterior, la columna se agrega sola al iniciar el backend y tus datos se conservan; los pedidos antiguos no tienen dueño, así que solo los ve el admin.

Ejemplo de pedido:

~~~json
{
  "cliente": "Camila Rodríguez",
  "disenoId": 1,
  "talla": "38",
  "fecha": "2026-12-15",
  "estado": "pendiente"
}
~~~

Los campos obligatorios son cliente, disenoId, talla y fecha. Los estados permitidos son pendiente, en_proceso, completado y cancelado. El diseño asociado debe existir y estar activo. La API devuelve errores de validación con el campo que debe corregirse. Un diseño con pedidos asociados no se elimina; se puede marcar inactivo para conservar el historial.

## Datos de prueba con Postman

La base SQLite no tiene tabla de clientes: el cliente es un campo de texto de cada pedido. Para cargar datos de ejemplo importa `backend/src/docs/postman-datos-de-prueba.json` en Postman y ejecuta en orden:

1. Dos diseños: `POST {{baseUrl}}/api/disenos` (uno por solicitud).
2. Cuatro pedidos (cuatro clientes): `POST {{baseUrl}}/api/pedidos` (uno por solicitud).
3. Verifica con `GET {{baseUrl}}/api/pedidos`.

Cada solicitud lleva **un solo objeto JSON** en el body (raw → JSON). Pegar dos objetos juntos produce el error "El cuerpo de la solicitud no contiene JSON válido". Ejemplo de diseño:

~~~json
{
  "nombre": "Aurora Runner",
  "estilo": "Deportivo",
  "colores": "Blanco y verde neón",
  "precioBase": 180000
}
~~~

Para ver el contenido de `backend/data/sneakers.sqlite` en VS Code instala la extensión SQLite Viewer (`qwtel.sqlite-viewer`). No edites el archivo `.sqlite` a mano.

### Pruebas locales sin iniciar sesión (solo desarrollo)

Las rutas de negocio exigen token y rol admin. Para probarlas en Postman sin cuenta admin, agrega temporalmente a `backend/.env`:

~~~env
NODE_ENV=test
AUTH_TEST_BYPASS=true
~~~

Por defecto el modo de pruebas actúa como admin. Para probar el rol usuario agrega también `AUTH_TEST_ROLE=usuario`. Reinicia `npm run dev`. Estas variables **desactivan la seguridad de la API**: úsalas solo en tu equipo, elimínalas al terminar y nunca las uses en un despliegue. Los archivos `.env` no se suben a Git.

## Solución de problemas

| Síntoma | Causa y solución |
|---|---|
| La pantalla dice "Configura el acceso" | `frontend/.env` no existe, tiene las variables vacías o usa nombres sin `VITE_`. Llénalo y reinicia `npm run dev`; recarga con Ctrl + Shift + R. |
| Postman responde 404 | Estás llamando al puerto del frontend. La API está en `http://127.0.0.1:3000/api/...`. |
| 400 "no contiene JSON válido" | El body tiene más de un objeto, comas sobrantes o comillas mal cerradas. Envía un solo objeto por solicitud. |
| 401 "Debes iniciar sesión" | Falta el token Bearer de Supabase. Inicia sesión o usa el modo de pruebas locales de arriba y reinicia el servidor. |
| 403 "no tiene permiso de administrador" | La cuenta es usuario y la operación es solo para admin (crear, editar o eliminar diseños; editar o eliminar pedidos). Para gestionar, asigna el rol admin con el SQL de la sección de Supabase y vuelve a iniciar sesión. |
| Error de CORS o red desde el navegador | El puerto del frontend no está en `FRONTEND_ORIGIN`. Agrégalo y reinicia. |
| Los cambios del `.env` no se aplican | Vite y Node leen el `.env` solo al arrancar. Detén todo con Ctrl + C y ejecuta `npm run dev`. |

## Arquitectura

La API separa responsabilidades para facilitar mantenimiento y explicación:

- backend/src/routes/: métodos y rutas HTTP.
- backend/src/middleware/: autenticación y autorización por rol.
- backend/src/controllers/: traducción entre HTTP, validación y respuesta.
- backend/src/validators/: reglas de campos, fechas e identificadores.
- backend/src/services/: reglas de negocio y consultas a SQLite.
- backend/src/config/ y backend/src/database/: conexión y esquema.
- backend/src/docs/: contrato OpenAPI y colección Postman.
- frontend/src/services/: consumo HTTP y configuración de Supabase.
- frontend/src/AccesoApp.jsx: flujo de acceso, registro y recuperación.
- frontend/src/App.jsx: panel de pedidos y diseños.

Flujo de una operación protegida:

~~~text
React -> servicio del frontend -> ruta Express -> middleware -> controlador
      -> validador/servicio -> SQLite -> respuesta HTTP -> React
~~~

Supabase Auth gestiona identidad y sesión; SQLite almacena los datos del taller. La autenticación se valida en el servidor. La interfaz por sí sola no protege la API.

## Documentación y Postman

- Documentación interactiva: http://localhost:3000/api/docs
- Especificación: backend/src/docs/openapi.json
- Colección: backend/src/docs/postman-collection.json
- Guía de autenticación y recuperación: docs/AUTENTICACION_SUPABASE.md
- Capas y sustentación: docs/ARQUITECTURA_Y_SUSTENTACION.md
- Guion de defensa y demostración: docs/DEFENSA_Y_DEMOSTRACION.md
- Recorrido manual: docs/GUIA_REVISION_MANUAL.md

En Postman completa baseUrl, supabaseUrl, supabasePublishableKey, email y password. Ejecuta primero la solicitud de inicio de sesión para guardar accessToken. Las operaciones de negocio requieren un token de una cuenta admin. Para probar recuperación, completa frontendUrl y asegúrate de permitir ese origen en Supabase.

## Comandos de revisión

Desde la raíz:

~~~powershell
npm test
npm run build
~~~

El primero ejecuta las pruebas existentes del backend. El segundo genera la compilación del frontend en frontend/dist.

## Seguridad

- Nunca subas `AUTH_TEST_BYPASS=true` ni `NODE_ENV=test` a un entorno publicado.
- No compartas la contraseña de la base de datos de Postgres de Supabase ni uses "Reset database password"; este proyecto no la necesita.
- Mantén los archivos .env en local y confirma con git status que no estén preparados para commit.
- Usa solamente claves publicables en el frontend.
- No pongas claves service_role, contraseñas ni tokens en el repositorio, capturas o documentación.
- Asigna el rol admin solo a cuentas autorizadas desde Supabase.
- Las rutas privadas se protegen en Express; no confíes únicamente en botones ocultos en React.
- La API limita el tamaño del JSON, valida los campos y establece encabezados de seguridad.
- Para entregar, confirma en GitHub que main contiene los cambios y que el equipo usa la misma versión.

## Preparación de la sustentación

La guía docs/ARQUITECTURA_Y_SUSTENTACION.md propone un recorrido de 10 a 15 minutos: problema, interfaz, acceso y recuperación, CRUD, una ruta protegida, arquitectura y reglas de negocio. Ajusten el tiempo y distribuyan los temas entre los integrantes.
