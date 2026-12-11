# Defensa y demostración de NoeKicks

Esta guía organiza una sustentación de 10 a 15 minutos y propone pruebas en vivo de la aplicación. La transcripción de clase insiste en demostrar la API con Swagger, revisar respuestas HTTP, mostrar recuperación de contraseña y explicar con coherencia la arquitectura, las rutas protegidas y el CRUD completo.

## Qué pidió la profesora en clase

En la transcripción, entre los minutos 1:17 y 1:22, la profesora recuerda que la sustentación debe evidenciar:

- Inicio de sesión y autenticación.
- Validación y recuperación de contraseña.
- Backend completo y CRUD para las funciones solicitadas.
- Rutas protegidas.
- Documentación de la API.
- Separación de responsabilidades: rutas, controladores, servicios y validadores.
- Pruebas de la API desde Swagger con Try it out, incluyendo operaciones GET, POST y DELETE y sus códigos HTTP.
- Una explicación coherente del caso y las decisiones del proyecto.
- Una exposición aproximada de 10 a 15 minutos.

## Guion sugerido para 10 a 15 minutos

### 1. Presentación del caso — 1 minuto

> Buenas tardes. Presentamos NoeKicks, una aplicación para que un taller de personalización de sneakers organice su catálogo de diseños y los pedidos de sus clientes. Elegimos este caso porque permite mostrar una necesidad concreta y trabajar autenticación, validación, operaciones CRUD y reglas de negocio.

Muestra el panel principal y señala las secciones Pedidos y Diseños, los contadores y el estado de conexión con la API.

### 2. Tecnologías y recorrido — 1 minuto

> El frontend está hecho con React y Vite. Se comunica con una API REST construida con Node.js y Express. Los pedidos y diseños se guardan en SQLite. Supabase Auth gestiona el registro, inicio de sesión, sesión y recuperación de contraseña.

Aclara que Supabase se usa para identidad y autenticación; SQLite guarda los datos de operación del taller.

### 3. Autenticación, roles y contraseñas — 2 minutos

1. Muestra la pantalla de inicio de sesión.
2. Explica que el registro y el inicio de sesión se envían a Supabase Auth.
3. Indica que el registro y el restablecimiento exigen al menos 8 caracteres, una mayúscula, una minúscula y un número, además de confirmar la contraseña.
4. Explica la diferencia entre autenticación y autorización: iniciar sesión identifica la cuenta; el rol admin permite usar el panel y las rutas de negocio.
5. Si el tiempo lo permite, muestra una cuenta sin rol admin en la pantalla de acceso restringido. Luego usa la cuenta autorizada para entrar al panel.
6. Muestra dónde se solicita la recuperación de contraseña. El enlace llega al correo y devuelve al usuario a la aplicación para crear una contraseña nueva.

No muestres contraseñas, claves ni tokens en la grabación, capturas o presentación.

### 4. Prueba de seguridad de las rutas — 1 minuto

Abre Swagger en http://localhost:3000/api/docs.

1. Ejecuta GET /api/health sin token. Debe responder 200 porque la ruta de salud es pública.
2. Ejecuta GET /api/pedidos sin autorizarte. Debe responder 401 porque falta un token válido.
3. Opcional: usa un token válido de una cuenta sin rol admin. La API debe responder 403.
4. Autorízate con una cuenta admin y repite GET /api/pedidos. Debe responder 200.

Puedes obtener un token de prueba desde la solicitud “Iniciar sesión (Supabase)” de la colección Postman. La colección guarda el access_token en la variable accessToken. En Swagger, usa Authorize y proporciona ese token. Trátalo como una contraseña temporal y no lo compartas.

### 5. Demostración del CRUD y las reglas — 4 a 5 minutos

Usa datos temporales de demostración, por ejemplo un diseño llamado “Demo defensa”. Así evitas modificar registros reales del equipo.

**Diseños**

- POST /api/disenos: crea un diseño con nombre, estilo, colores y precio base positivo. Debe responder 201.
- GET /api/disenos: confirma que aparece en la lista. Debe responder 200.
- PUT /api/disenos/{id}: cambia el precio o el estado. Debe responder 200.
- DELETE /api/disenos/{id}: un diseño sin pedidos relacionados se puede eliminar y responde 200.
- Regla importante: si el diseño ya tiene pedidos, eliminarlo responde 409. Se conserva el historial; puede marcarse como inactivo.

**Pedidos**

- POST /api/pedidos: registra un pedido con cliente, diseño activo, talla, fecha y estado. Debe responder 201.
- GET /api/pedidos y GET /api/pedidos/{id}: muestran el pedido y el diseño asociado. Deben responder 200.
- PUT /api/pedidos/{id}: cambia, por ejemplo, el estado a en_proceso. Debe responder 200.
- DELETE /api/pedidos/{id}: elimina el pedido temporal y responde 200.

Para enseñar validaciones, intenta enviar un pedido sin cliente o con una fecha inválida. La API debe responder 400 y explicar qué campo se debe corregir. También puedes intentar pedir un diseño inexistente o inactivo: la API debe rechazarlo. Si borras el pedido de demostración, podrás volver a eliminar el diseño temporal que tenía asociado.

### 6. Explicación de la arquitectura — 2 minutos

Recorre estos archivos en VS Code:

- backend/src/routes: declara los endpoints y los conecta con controladores.
- backend/src/middleware/auth.middleware.js: valida el token y exige el rol admin en rutas de diseños y pedidos.
- backend/src/controllers: recibe la solicitud HTTP, ejecuta validaciones y arma la respuesta.
- backend/src/validators: valida campos, fechas, estados e identificadores.
- backend/src/services: aplica reglas de negocio y consulta SQLite.
- backend/src/config y backend/src/database: configuración de conexión y esquema de datos.
- backend/src/docs/openapi.json: contrato de la API que muestra Swagger.
- backend/src/docs/postman-collection.json: solicitudes preparadas para probar autenticación y CRUD.
- frontend/src/services/api.js: agrega el token de Supabase a las solicitudes del frontend.
- frontend/src/AccesoApp.jsx: registro, inicio, rol de acceso y recuperación de contraseña.
- frontend/src/App.jsx: panel y formularios de pedidos y diseños.

Puedes resumir el flujo así:

~~~text
React → servicio del frontend → ruta Express → middleware
      → controlador → validador/servicio → SQLite → respuesta HTTP
~~~

> Esta separación facilita entender dónde se valida una solicitud, dónde se aplican las reglas y dónde se consulta la base de datos. También evita concentrar toda la lógica en un único archivo.

### 7. Cierre — 1 minuto

> Como resultado, NoeKicks reúne en un mismo lugar la gestión de diseños y pedidos, aplica validaciones y controla el acceso tanto en la interfaz como en el servidor. Además, documentamos la API y preparamos pruebas para comprobar las operaciones y sus respuestas. Gracias.

## Matriz de pruebas para la sustentación

| Prueba | Resultado esperado |
|---|---|
| GET /api/health sin token | 200 |
| GET /api/pedidos sin token | 401 |
| Ruta de negocio con token, pero sin rol admin | 403 |
| GET a una ruta protegida con cuenta admin | 200 |
| POST válido de diseño o pedido | 201 |
| PUT válido | 200 |
| DELETE válido | 200 |
| Campo obligatorio ausente o inválido | 400 |
| Identificador inexistente | 404 |
| Intento de eliminar diseño con pedidos asociados | 409 |

Los estados 401 y 403 son distintos: 401 significa que la sesión/token falta o no es válido; 403 significa que la identidad se reconoció, pero no tiene el permiso necesario.

## Preparación antes de presentar

- [ ] Actualizar el equipo con git pull origin main.
- [ ] En la carpeta raíz, instalar dependencias con npm install.
- [ ] Confirmar que backend/.env y frontend/.env existen y apuntan al mismo proyecto Supabase. Nunca se suben al repositorio.
- [ ] En Supabase, permitir como Redirect URLs el origen local de Vite y comprobar que la cuenta de demostración tenga rol admin.
- [ ] Iniciar la aplicación con npm run dev y abrir la URL que Vite muestra en la terminal.
- [ ] Confirmar que el indicador del panel diga Conectado.
- [ ] Abrir /api/health y /api/docs.
- [ ] Ejecutar npm test: en la revisión del código publicado pasaron 28 pruebas.
- [ ] Ejecutar npm run build: la compilación de producción finalizó correctamente en la revisión del código publicado.
- [ ] Preparar registros temporales y confirmar que no se modificarán datos reales.
- [ ] Probar el correo de recuperación con anticipación; su entrega depende de la configuración de correo de Supabase.
- [ ] Cerrar sesión y retirar el token de Swagger/Postman al terminar la demostración.

Las pruebas automáticas cubren validaciones y operaciones de diseños. La secuencia de autenticación, autorización y recuperación debe comprobarse también manualmente con el proyecto Supabase configurado. La lista anterior es el recorrido para hacer esa comprobación en vivo; no debe presentarse como una prueba manual ya ejecutada si todavía no la han realizado.

## Preguntas probables

**¿Por qué se valida el token en Express si el usuario ya inició sesión en React?**  
Porque la interfaz no protege la API. El servidor verifica el token en cada solicitud a diseños y pedidos.

**¿Qué diferencia hay entre autenticación y autorización?**  
La autenticación confirma quién inició sesión. La autorización comprueba si esa cuenta tiene el rol requerido.

**¿Por qué hay controladores y servicios separados?**  
El controlador se ocupa de HTTP y de las respuestas. El servicio concentra reglas y acceso a datos. Así es más fácil mantener y explicar cada parte.

**¿Por qué no se permite borrar un diseño que ya tiene pedidos?**  
Para no perder la relación ni el historial del taller. Se puede marcar como inactivo y evitar que se use en pedidos nuevos.

**¿Qué demuestra Swagger?**  
Permite ejecutar solicitudes HTTP contra la API y observar el código de respuesta y el JSON devuelto. La profesora indicó probar allí GET, POST y DELETE durante la sustentación.

**¿Qué pasa si se presenta un error?**  
Se explica el código HTTP, se revisa el mensaje devuelto por la API y se identifica si el problema está en los datos, la sesión, el rol o la disponibilidad del servicio.
