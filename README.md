# Personalización de Sneakers

Base inicial para la actividad de desarrollo full-stack. El repositorio separa el cliente React del servidor Express y crea una base SQLite con las dos entidades del caso.

## Estado de esta base

La estructura y la conexión inicial están preparadas. El servidor expone `/api/health` y `/api/docs`; las operaciones CRUD, la autenticación real y las pantallas de gestión quedan para que el equipo las implemente en sus ramas.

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
- Documentación inicial: `http://localhost:3000/api/docs`
- Base SQLite: se crea automáticamente en `backend/data/sneakers.sqlite`

La página inicial consulta `/api/health` y muestra si el servidor responde.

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

La base de datos ya define las tablas, la relación por `diseno_id`, el precio positivo y los estados permitidos. El endpoint de pedidos deberá comprobar también que el diseño exista y esté activo. Se recomienda bloquear la eliminación de diseños que ya estén vinculados a pedidos, conservando el historial.

## Rutas CRUD que el equipo debe implementar

Para las dos entidades, acuerden estas rutas antes de repartir el trabajo:

- `GET /api/disenos` y `GET /api/disenos/:id`
- `POST /api/disenos`
- `PUT /api/disenos/:id`
- `DELETE /api/disenos/:id`
- `GET /api/pedidos` y `GET /api/pedidos/:id`
- `POST /api/pedidos`
- `PUT /api/pedidos/:id`
- `DELETE /api/pedidos/:id`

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
