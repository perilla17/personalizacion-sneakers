# NoeKicks · Personalización de Sneakers

Aplicación full-stack para gestionar diseños y pedidos de personalización de sneakers. El proyecto usa React, Express y SQLite, con una interfaz de estética gamer neón adaptada al taller NoeKicks.

## Estado de esta base

Incluye CRUD de pedidos y diseños, autenticación con Supabase, acceso de administrador, documentación OpenAPI y una colección de Postman para recorrer la API.

## Requisitos

- Node.js 22.13 o superior
- npm

## Preparación

Desde la carpeta raíz del proyecto:

```bash
npm install
```

Crea archivos de configuración locales copiando los ejemplos:

PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

macOS o Linux:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Completa las variables de Supabase descritas abajo. No subas archivos .env ni claves secretas a GitHub. El cliente usa solo la clave publicable; nunca pongas la clave service_role en el frontend.

## Iniciar cliente y servidor

Desde la raíz:

```bash
npm run dev
```

- Cliente: `http://localhost:5173`
- API: `http://localhost:3000/api/health`
- Documentación interactiva: `http://localhost:3000/api/docs`
- Base SQLite: se crea automáticamente en `backend/data/sneakers.sqlite`

La aplicación consulta la API y muestra el estado de conexión, el resumen de pedidos, una tabla de seguimiento y el formulario de registro y edición.

## Pedidos

La interfaz usa `disenoId` en las peticiones y la API lo relaciona con `pedidos.diseno_id` en SQLite.

- `GET /api/pedidos` y `GET /api/pedidos/:id`
- `POST /api/pedidos`
- `PUT /api/pedidos/:id`
- `DELETE /api/pedidos/:id`
- `GET /api/disenos` (solo activos; selector de pedidos)
- `GET /api/disenos?incluirInactivos=true` (catálogo de diseños)
- `GET /api/disenos/:id`, `POST /api/disenos`, `PUT /api/disenos/:id` y `DELETE /api/disenos/:id`

El cuerpo para crear o editar un pedido es JSON:

```json
{
  "cliente": "Camila Rodríguez",
  "disenoId": 1,
  "talla": "38",
  "fecha": "2026-12-07",
  "estado": "pendiente"
}
```

Antes de guardar, la API comprueba que el diseño exista y esté activo. Si está inactivo responde HTTP 400 con `No se puede pedir un diseño inactivo.`; si no existe, informa que el diseño no existe. Los errores de validación incluyen el detalle del campo. La documentación interactiva está en `http://localhost:3000/api/docs`.

## Modelo acordado

### Diseños

- `id`: identificador
- `nombre`: nombre del diseño
- `estilo`: estilo del calzado
- `colores`: colores del diseño
- `precio_base`: número mayor que cero
- `estado`: `activo` o `inactivo`

### Pedidos

- `id`: identificador
- `cliente`: nombre del cliente
- `diseno_id`: referencia a un diseño existente
- `talla`: talla solicitada
- `fecha`: fecha del pedido
- `estado`: `pendiente`, `en_proceso`, `completado` o `cancelado`

La base de datos define las tablas, la relación por `diseno_id`, el precio positivo y los estados permitidos. La API de pedidos comprueba que el diseño exista y esté activo. Desde la sección **Diseños** puedes crear diseños activos, que aparecerán inmediatamente en el selector de pedidos. Los diseños vinculados a pedidos no se pueden borrar; se pueden marcar como inactivos para conservar el historial.

## Acceso y autorización

Las rutas de pedidos y diseños requieren un token válido de Supabase y el rol de administrador (app_metadata.role = "admin"). El endpoint de salud y la documentación OpenAPI quedan públicos. La aplicación no permite que una persona se asigne el rol desde el registro.

1. Crea o usa un proyecto de Supabase.
2. Copia el URL del proyecto y la clave publicable en backend/.env (SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY) y en frontend/.env (VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY).
3. Reinicia el servidor con npm run dev.
4. Registra una cuenta desde la pantalla de acceso. Si Supabase pide confirmación, confirma el correo.
5. En el SQL Editor de Supabase, asigna el rol a la cuenta del integrante que administrará el sistema. Sustituye el correo de ejemplo por el correo autorizado:

~~~sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'admin@ejemplo.com';
~~~

Cierra sesión y vuelve a entrar para renovar el token con el rol actualizado. La API verifica cada token con Supabase y el backend lee el rol desde app_metadata, que no puede cambiarse desde el formulario público. El resto de las cuentas recibe HTTP 403.

Mantén SUPABASE_SERVICE_ROLE_KEY fuera del cliente y del repositorio. La aplicación no necesita esa clave para validar sesiones.

## Documentación y Postman

- OpenAPI/Swagger: http://localhost:3000/api/docs
- Colección importable: backend/src/docs/postman-collection.json
- Base URL local de la API: http://localhost:3000

En Postman, define baseUrl, supabaseUrl, supabasePublishableKey, email y password en las variables de la colección. Ejecuta primero Iniciar sesión (Supabase); la respuesta guarda accessToken para las solicitudes privadas. Luego prueba salud, diseños y pedidos. Las solicitudes de negocio requieren una sesión con rol de administrador.

## Organización sugerida

```text
frontend/src/              Aplicación React
frontend/src/services/     Peticiones HTTP al backend
backend/src/config/        Conexión a SQLite
backend/src/routes/        Rutas de la API
backend/src/controllers/   Controladores por entidad (por crear)
backend/src/services/      Reglas de negocio (por crear)
backend/src/middlewares/   Autenticación y errores (por crear)
backend/src/database/      Esquema SQL
backend/src/docs/          OpenAPI inicial
```

## Seguridad y revisión antes de entregar

- Mantén credenciales privadas solo en archivos .env locales; los archivos .env.example no llevan valores reales.
- El middleware del servidor verifica el token de Supabase; React solo oculta pantallas, no reemplaza la autorización del backend.
- Las rutas de diseños y pedidos requieren rol admin; salud y Swagger permanecen públicos.
- CORS permite solo el origen declarado en FRONTEND_ORIGIN; el JSON tiene un límite de 20 KB y la API agrega encabezados de seguridad.
- La validación de datos existente conserva los límites y reglas del proyecto.
- Ejecuta las comprobaciones del proyecto antes de integrar: npm test --workspace=backend y npm run build --workspace=frontend.
- Revisa que el archivo .env no aparezca en los cambios con git status antes de hacer push.
