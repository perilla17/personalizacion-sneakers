# Personalización de Sneakers

Aplicación full-stack para registrar y gestionar pedidos de personalización de sneakers. El repositorio separa el cliente React del servidor Express y usa SQLite para guardar diseños y pedidos.

## Estado de esta base

Incluye el CRUD de pedidos, la gestión de diseños para alimentar el selector y pantallas para listar, registrar, editar y eliminar ambos registros. La autenticación real continúa pendiente.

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

Por ahora no hace falta completar las variables de Supabase: la autenticación está pendiente. No subas los archivos `.env` a GitHub. El `.gitignore` ya los excluye; sí se pueden versionar los archivos `.env.example` sin credenciales reales.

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

## Rutas pendientes

El CRUD de pedidos y el catálogo CRUD de diseños ya están implementados.

Las rutas de negocio deberán requerir token Bearer cuando se conecte Supabase Auth. El endpoint de salud puede permanecer público para verificar que la API inició.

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

## Seguridad

- Mantén credenciales solo en archivos `.env` locales.
- Usa `.env.example` para mostrar nombres de variables sin sus valores privados.
- No subas `node_modules`, archivos de base de datos ni tokens.
- Antes de entregar, implementen la verificación del token en backend y la protección de rutas privadas del frontend.
