# Arquitectura y guía de sustentación

## Caso y alcance

NoeKicks es un taller de personalización de sneakers. La aplicación organiza dos entidades principales: diseños disponibles y pedidos asociados a un diseño. Un pedido guarda cliente, diseño, talla, fecha y estado.

## Capas del backend

~~~text
Navegador React
  -> servicios del frontend (fetch + token Supabase)
  -> rutas Express
  -> middleware de autenticación y rol
  -> controladores
  -> validadores y servicios
  -> SQLite
~~~

- Rutas: declaran los métodos HTTP y delegan cada solicitud al controlador.
- Middleware: valida el token y exige el rol admin en diseños y pedidos. Salud y Swagger son públicos.
- Controladores: reciben req/res, ejecutan validación y traducen resultados del servicio a códigos HTTP.
- Validadores: revisan campos, fechas, estados e identificadores antes de acceder a la base.
- Servicios: concentran consultas, reglas de negocio y operaciones CRUD.
- Configuración de base de datos: crea SQLite y las tablas necesarias.
- OpenAPI y Postman: documentan y permiten recorrer la API.

La ruta de pedidos sigue esta separación en backend/src/routes, backend/src/controllers, backend/src/validators y backend/src/services. Los diseños ya usan la misma separación.

## Reglas de negocio importantes

- Un pedido debe apuntar a un diseño existente y activo.
- Un diseño que tenga pedidos asociados no se elimina; se puede marcar como inactivo para conservar el historial.
- El cliente, talla, fecha, precio, estado e identificadores se validan antes de guardar.
- Los pedidos pueden estar pendientes, en proceso, completados o cancelados.
- Los endpoints de negocio requieren sesión válida y rol admin.

## Preparar una sustentación de 10 a 15 minutos

1. Presentar NoeKicks y el problema de llevar diseños y pedidos de forma organizada (1 minuto).
2. Mostrar la interfaz y el flujo de registro/inicio de sesión (2 minutos).
3. Mostrar recuperación de contraseña desde la solicitud del correo hasta el cambio (2 minutos).
4. Recorrer el CRUD de diseños y explicar validaciones (2 minutos).
5. Crear y actualizar un pedido asociado a un diseño activo (2 minutos).
6. Mostrar una ruta protegida y Swagger o Postman (2 minutos).
7. Explicar las capas y una regla de negocio; cerrar con decisiones de seguridad (2 minutos).

Ajusten la duración a lo que indique la profesora y repartan las secciones entre los integrantes.

## Preguntas que pueden hacer

**¿Por qué el servidor comprueba el token si React ya tiene inicio de sesión?**  
La interfaz no es una barrera de seguridad. El backend valida cada token para impedir que una solicitud directa a la API omita la pantalla.

**¿Por qué el rol está en app_metadata?**  
El rol lo asigna una persona administradora desde Supabase. La cuenta no puede elevar su propio permiso mediante el formulario de registro.

**¿Por qué no borrar un diseño que ya tiene pedidos?**  
Se conserva la relación y el historial. Marcarlo inactivo evita nuevos pedidos sin perder los existentes.

**¿Qué hace cada capa?**  
La ruta dirige la solicitud; el controlador maneja HTTP; el validador revisa datos; el servicio aplica reglas y consulta SQLite; el middleware autoriza la operación.

**¿Dónde se recupera la contraseña?**  
Supabase envía el enlace. La app detecta PASSWORD_RECOVERY y actualiza la contraseña con updateUser. El redirect debe estar permitido en URL Configuration.
