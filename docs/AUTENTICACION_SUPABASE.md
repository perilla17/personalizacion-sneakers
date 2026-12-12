# Acceso y recuperación de contraseña

NoeKicks usa Supabase Auth para registrar cuentas, iniciar sesión y recuperar contraseñas. El cliente pide el token de sesión; el servidor Express valida ese token y comprueba el rol antes de permitir el CRUD.

## Variables locales

Copia los archivos de ejemplo a archivos locales:

~~~powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
~~~

En frontend/.env configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY. En backend/.env configura SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY. Los dos pares deben pertenecer al mismo proyecto.

No publiques archivos .env, contraseñas ni claves privadas. La clave publicable sí se usa en el navegador; una clave service_role nunca debe aparecer en el frontend.

## Permitir los enlaces de recuperación

En el Dashboard del proyecto de Supabase abre Authentication y luego URL Configuration. Agrega a Redirect URLs el origen local que muestra Vite:

- http://127.0.0.1:5173
- http://localhost:5173

La aplicación envía window.location.origin como destino de retorno. El destino debe estar permitido en Supabase. Cuando se despliegue el sitio, agrega también el dominio publicado.

## Crear el primer administrador

1. Registra una cuenta desde NoeKicks.
2. Confirma el correo si Supabase lo solicita.
3. En el SQL Editor, asigna el rol únicamente a la cuenta autorizada. Cambia el correo de ejemplo por el correo exacto:

~~~sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"role":"admin"}'::jsonb
where email = 'admin@ejemplo.com';
~~~

4. Comprueba el cambio:

~~~sql
select email, raw_app_meta_data ->> 'role' as role
from auth.users
where email = 'admin@ejemplo.com';
~~~

El resultado debe mostrar admin. Cierra sesión en NoeKicks y vuelve a iniciar sesión para recibir un token actualizado. Una cuenta sin el rol recibe acceso restringido en la interfaz y HTTP 403 en las rutas del servidor.

## Reglas de contraseña

El formulario de registro y recuperación pide una contraseña de al menos 8 caracteres, con una mayúscula, una minúscula y un número. También solicita confirmarla. Supabase debe mantener una política compatible con estas reglas en la configuración de Auth.

## Recuperar una contraseña

1. En la pantalla de inicio de sesión, pulsa ¿Olvidaste tu contraseña?.
2. Escribe el correo de la cuenta y solicita el enlace.
3. Abre el correo y entra al enlace. Supabase devuelve a la aplicación.
4. La aplicación detecta el evento PASSWORD_RECOVERY, muestra el formulario de contraseña nueva y llama a updateUser.
5. Al guardar, pulsa Volver a iniciar sesión e inicia sesión con la nueva contraseña.

El mensaje de solicitud no revela si el correo existe. Si el mensaje aparece pero el correo no llega, revisa spam, URL Configuration y la entrega de correo de Supabase. Para pruebas repetidas o entrega real puede ser necesario configurar un proveedor SMTP en Auth.

## Responsabilidades

- Supabase maneja credenciales, sesiones, confirmaciones y correo de recuperación.
- React muestra los formularios y valida los campos antes de enviarlos.
- Express verifica el token Bearer con Supabase.
- El rol admin se lee de app_metadata, que una persona no puede modificar desde el formulario público.
- La protección real está en el middleware del backend; ocultar botones en React no reemplaza esa verificación.
