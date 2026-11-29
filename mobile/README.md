# Platform Monitoring Employees

Aplicacion movil para tecnicos de servicio en campo. Permite autenticarse,
consultar trabajos asignados y registrar avances desde el dispositivo, incluso
cuando la conectividad es intermitente.

## Características

- Registro, inicio y cierre de sesión mediante la API HTTP y Supabase Auth.
- Persistencia segura de la sesión con `expo-secure-store`.
- Rutas protegidas para el tecnico mediante Expo Router.
- SQLite local como fuente de lectura para el trabajo de campo.
- Refresco de trabajos desde la API HTTP cuando hay conectividad.
- Registro local de llegada con hora y cola de sincronizacion.
- Captura local de fotos y notas de voz, con subida diferida.
- Notas de servicio y firmas SVG guardadas en SQLite.
- Avisos push de asignación/cambios de estado, con navegación a Hoy o al detalle
  (requiere build nativo y configuración de Expo/Firebase/Supabase).
- CRUD autenticado de técnicos, clientes y órdenes de trabajo.
- Políticas RLS para proteger perfiles, trabajos, clientes y evidencias.

## Tecnologias

- Expo SDK 54
- React Native
- TypeScript estricto
- Expo Router
- NativeWind v5 y Tailwind CSS v4
- Supabase Auth y PostgreSQL
- `expo-audio` y `expo-crypto`
- `expo-sqlite`
- `expo-secure-store`
- `expo-image-picker`
- Zustand

## Configuración de Tailwind: NativeWind v5, no v4

Este proyecto usa **NativeWind v5**, que es *CSS-first*: reemplaza los cuatro
archivos clásicos de v4 (`tailwind.config.ts`, `@tailwind` en el CSS,
`babel.config.js`) por una configuración más corta. La tabla equivale cada
punto esperado a dónde vive de verdad en este repo:

| Se espera (NativeWind v4) | En este proyecto (NativeWind v5) | Por qué cambia |
| --- | --- | --- |
| `tailwind.config.ts` con el preset de NativeWind y `content` apuntando a `app/` y `src/` | **No existe.** No hace falta: v5 no lee `content`, escanea el proyecto directamente. | v4 requería un archivo JS para decirle a Tailwind qué escanear; v5 lo detecta solo. |
| `global.css` con las tres directivas `@tailwind base/components/utilities` | `global.css` (ver abajo), con `@import` en vez de `@tailwind` | Tailwind v4 cambió su propia sintaxis de configuración; NativeWind v5 sigue esa sintaxis, no la de v3/v4. |
| `babel.config.js` con el plugin de NativeWind | **No existe, y no debe crearse.** | v5 eliminó el *JSX transform* de Babel; la transformación de `className` ahora la hace el plugin de Metro. |
| `metro.config.js` ajustado para NativeWind | `metro.config.js` (ver abajo) | Igual en ambas versiones: es la única pieza de configuración de build que v5 conserva sin cambios de fondo. |

Contenido real de los dos archivos que sí existen:

```css
/* global.css */
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);
@import "tailwindcss/utilities.css";

@import "nativewind/theme";
```

```js
// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const { withNativewind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
config.resolver.assetExts = [...config.resolver.assetExts, "wasm"];

module.exports = withNativewind(config);
```

`global.css` se importa una sola vez en `app/_layout.tsx`, igual que pide la
lista de requisitos. `postcss.config.mjs` es la única pieza adicional que v5
sí necesita y v4 no: conecta Tailwind v4 con PostCSS.

**No degradar a NativeWind v4 para que los cuatro archivos "clásicos"
existan.** v5 ya está instalado y el bundle de Android se exporta correctamente.
La validación de interfaz en dispositivo físico debe comprobarse por separado;
bajar de versión solo para calzar con una lista pensada para la versión
anterior cambiaría la configuración existente.

## Requisitos

- Node.js LTS
- npm
- Expo Go compatible con Expo SDK 54, o un development build compatible
- Proyecto de Supabase

## Instalacion

```powershell
npm ci
```

## Estilos

NativeWind v5 usa Tailwind CSS v4 con configuración basada en CSS. Los estilos
globales se configuran en `global.css` y el plugin de Metro aplica NativeWind;
no se necesita la configuración de contenido heredada de NativeWind v4.
`babel.config.js` conserva el preset estándar de Expo; NativeWind v5 aplica la
transformación de `className` desde `metro.config.js`, por lo que no se debe
agregar el preset heredado `nativewind/babel`.

## Configuración de Supabase

1. Crea un proyecto en Supabase.
2. En **Authentication > Providers > Email**, habilita el proveedor Email.
3. En **SQL Editor**, aplica las migraciones y condiciones para base nueva o
   existente según [`docs/supabase/README.md`](docs/supabase/README.md). Esa guía
   es la fuente de verdad del orden completo.
4. Configura la confirmacion de correo segun el entorno.
5. Crea un usuario desde la aplicacion o desde **Authentication > Users**.

El esquema crea las tablas `profiles`, `trabajos`, `evidencias` y `clientes`,
relacionadas con `auth.users`. También crea triggers, índices, un bucket privado
para evidencias y políticas RLS. Las políticas aplicadas limitan el acceso a los
datos que pertenecen al usuario autenticado.

## Variables de entorno

Copia el archivo de ejemplo:

```powershell
Copy-Item .env.example .env.local
```

Completa `.env.local` con valores públicos. Este archivo lo lee Expo, por lo
que solo puede contener variables con prefijo `EXPO_PUBLIC_`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publica
EXPO_PUBLIC_API_URL=https://platform-monitoring-employes.onrender.com
```

Puedes obtenerlos en **Project Settings > API**:

- **Project URL** -> `EXPO_PUBLIC_SUPABASE_URL`
- **Publishable key** o antigua **anon key** -> `EXPO_PUBLIC_SUPABASE_ANON_KEY`

`EXPO_PUBLIC_API_URL` debe apuntar al backend. Para el APK y pruebas desde redes
externas, usa la URL HTTPS pública de Render:
`https://platform-monitoring-employes.onrender.com`. Para desarrollo con un
backend local, puede apuntar a `http://<IP-LAN-del-computador>:3000`; no uses
`localhost` en un teléfono físico.

Nunca uses `service_role`, claves secretas, contraseñas ni tokens privados en
la aplicación móvil. `.env.local` está excluido de Git.

## Crear un trabajo de prueba

Despues de crear un usuario, ejecuta esta consulta en Supabase reemplazando el
correo:

```sql
insert into public.trabajos (
  tecnico_id,
  cliente,
  direccion,
  descripcion,
  hora_programada,
  estado
)
select
  id,
  'Cliente de prueba',
  'Carrera 10 #20-30',
  'Revision de mantenimiento',
  now(),
  'ASIGNADO'
from auth.users
where email = 'tu-correo@ejemplo.com';
```

## Ejecutar

Desde la raíz del repositorio, en la primera terminal inicia el backend.
Escucha en todas las interfaces de red (`0.0.0.0`) para aceptar conexiones
desde un celular en la misma Wi-Fi:

```powershell
Set-Location .\backend
npm run dev
```

En otra terminal, también desde la raíz, arranca Expo limpiando la caché:

```powershell
Set-Location .\mobile
npx expo start --clear
```

Opciones de prueba:

- Presiona `a` para abrir en un emulador Android configurado.
- Escanea el QR desde Expo Go en un dispositivo movil.
- Usa `npx expo start --tunnel` si la red local no permite conexiones LAN.
- `npm start -- --clear` conserva una `EXPO_PUBLIC_API_URL` HTTPS configurada.
  Para cambiar explícitamente a un backend local, ejecuta primero
  `npm run sync-ip`; el script no reemplaza URLs HTTPS.

Despues de cambiar `.env.local`, reinicia Expo para que las variables se
carguen nuevamente.

## Backend HTTP y Supabase

El móvil envía inicio/registro de sesión y las operaciones de negocio al backend
HTTP. Supabase JS conserva/restaura la sesión local; además, la app lee el perfil
propio para conocer el rol bajo RLS (también lo consulta la tarea de sincronía
en segundo plano). El CRUD, la lectura de órdenes y la cola de sincronización
usan la API Express, que valida el Bearer y crea un cliente Supabase con el
token de la persona.

```powershell
cd ..\backend
Copy-Item .env.example .env
# Completa las variables requeridas en backend/.env
npm install
npm run dev
```

Completa `backend/.env` de esta forma:

```env
PORT=3000
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_ANON_KEY=tu-clave-publica
SUPABASE_SERVICE_ROLE_KEY=tu-clave-service-role-secreta
CORS_ORIGIN=*
```

| Variable | Uso |
| --- | --- |
| `PORT` | Puerto del servidor Express; por defecto `3000`. |
| `SUPABASE_URL` | URL del proyecto de Supabase. |
| `SUPABASE_ANON_KEY` | Clave pública usada para validar sesiones y aplicar RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave secreta usada por el backend para Auth administrativo y tokens push. |
| `CORS_ORIGIN` | Origen permitido para CORS; `*` solo para desarrollo. Restringir en producción. |

Obtén `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` en
**Supabase > Project Settings > API**. La clave `SUPABASE_SERVICE_ROLE_KEY`
no debe copiarse a `.env.local`, al código móvil ni a Git. El backend puede usar
las variables públicas de `mobile/.env.local` como respaldo de desarrollo para
la URL y la anon key, pero siempre requiere su propio
`SUPABASE_SERVICE_ROLE_KEY`.

## API HTTP

`GET /health`, `POST /auth/register` y `POST /auth/login` son públicos. Las
demás rutas requieren `Authorization: Bearer <access_token>`.

| Ruta | Operaciones implementadas |
| --- | --- |
| `/auth/logout` | `POST` para cerrar sesión en el cliente. |
| `/sync` | `POST` para procesar hasta 50 operaciones locales de trabajos o evidencias mediante `sync_trabajos`; usa `event_id` para deduplicar reintentos (migración Supabase 012). |
| `/evidencias/upload` | `POST` multipart para subir fotos o audio M4A al bucket privado. |
| `/tecnicos` | `GET`, `POST`, `GET /:id`, `PATCH /:id`, `DELETE /:id` (baja lógica del perfil permitido por RLS). |
| `/clientes` | `GET`, `POST`, `GET /:id`, `PATCH /:id`, `DELETE /:id`. |
| `/ordenes` | `GET`, `POST`, `GET /:id`, `PATCH /:id`, `DELETE /:id`. |

La API valida la sesión con Supabase, crea un cliente por solicitud con el
token Bearer y deja que las políticas RLS apliquen sobre PostgreSQL y Storage.
Las transiciones del servidor se comparan con el estado persistido. Completar
requiere una firma SVG con trazo sincronizada y al menos una foto; cerrar requiere
reporte aprobado; cancelar requiere motivo.

## Flujo de prueba

```text
Registro -> Confirmacion de correo -> Inicio de sesion
    -> Trabajo ASIGNADO -> Voy en camino -> Marcar llegada
    -> Fotos -> Nota de voz o nota escrita -> Firma SVG -> Trabajo COMPLETADO
```

La llegada y las evidencias se guardan primero en SQLite. La firma SVG, el
cambio a `COMPLETADO` y sus elementos de sincronización se escriben en una sola
transacción, después de validar las guardas de la máquina de estados. El técnico
no debe quedar bloqueado por una pérdida de conectividad.

## Sincronización

SQLite es la fuente de lectura inmediata del técnico. Al marcar que va en
camino o llegada, guardar una nota, foto, audio o firma, la app
actualiza primero la base local y encola operaciones. Al enfocar las pantallas
de trabajos y al usar el botón de sincronización, intenta enviar la cola a la
API; las fotos y grabaciones locales se suben antes al bucket privado y luego se
registran sus rutas.

Un fallo de red no bloquea esas acciones locales ni oculta la copia leída de
SQLite. La cola se envía por lotes atómicos y una respuesta de conflicto conserva
las operaciones pendientes y marca el trabajo `CONFLICTO`. Las fotos y
grabaciones se suben con una ruta estable para que un reintento no cree otro
objeto remoto. Cada operación conserva su `event_id` UUID entre reintentos; la
migración 012 permite que el servidor deduplique esas operaciones.

Además, la cola se reintenta automáticamente al iniciar sesión cuando el perfil
está disponible, al recuperar la conexión, al volver la app a primer plano y
cada 30 segundos mientras haya operaciones pendientes. Si falla, los intentos
periódicos aplican una espera creciente de hasta cinco minutos; los eventos de
conexión e inicio/retorno a la app pueden reintentarlo antes. Una tarea del
sistema operativo sirve como respaldo en segundo plano: su intervalo mínimo es
de 15 minutos, depende del sistema y requiere un APK o development build (no
funciona en Expo Go ni en web). La validación en modo avión y la recuperación de
conexión en un dispositivo físico siguen pendientes.

## Notificaciones push

Las notificaciones remotas se envían desde el backend con Expo Push. Al iniciar
sesión, la app crea el canal Android, solicita el permiso del sistema y registra
el token en `push_tokens` mediante `PUT /auth/token-push`. La tabla tiene RLS
activo y no concede acceso a los clientes; el servidor la gestiona con
`SUPABASE_SERVICE_ROLE_KEY`. Al cerrar sesión, la app intenta borrar el token.
Si el sistema rechaza permisos, no se registra el token y el resto de la app
continúa disponible.

El backend envía un aviso al técnico cuando el administrador crea una orden
asignada o cambia su estado, y avisa a los administradores cuando un técnico
completa un trabajo. Los pasos intermedios del técnico no generan avisos. Un
aviso por una asignación abre Hoy para que la app descargue la orden; los demás
tipos abren el detalle del trabajo. La respuesta a una notificación recibida
con la app cerrada se retiene hasta que haya sesión.

Límites actuales: cada asignación genera su propio aviso (no se agrupan ni se
informa un contador de nuevas órdenes); los conflictos de sincronización
`CONFLICTO` no generan notificación; no se programan notificaciones locales que
haya que actualizar o cancelar. Antes de pedir el permiso del sistema tampoco
se muestra una explicación propia dentro de la app. El backend elimina tokens
que Expo informa como `DeviceNotRegistered`.

El push remoto no funciona en Expo Go para Android ni en web; requiere un build
nativo. Antes de distribuirlo, confirma la URL HTTPS del backend y las
credenciales FCM/EAS con las personas responsables de esos servicios. El código
y las pruebas unitarias no demuestran entrega real: siguen pendientes pruebas
en primer plano, segundo plano y apertura en frío en un teléfono configurado.
También sigue pendiente probar el modo avión y la recuperación de conexión en
un dispositivo físico, y aplicar la migración 012 en Supabase.

## Validación y pruebas

```bash
# Ejecutar desde mobile/
npx tsc --noEmit
npm run lint
npm test
npx expo export --platform android

# Ejecutar desde backend/ en otra terminal
npm test
npm run typecheck
```

Cada módulo revisa lo suyo con su propia configuración de TypeScript. Consulta
`../backend/README.md` para la configuración del servidor.

Las suites `node:test` cubren las transiciones móviles y del servidor, las
guardas de firma SVG y el mapeo de errores de autenticación. Los comandos que se
ejecutaron y sus resultados están registrados en
`docs/entrega-tecnicos-campo.md`. La validación manual con Supabase y en un
dispositivo físico sigue pendiente.

## Estructura

```text
mobile/
  app/                Rutas Expo Router (solo enrutamiento)
  src/
    screens/          Pantallas por área: auth, tecnico, trabajo, cuenta, crud
      <área>/
        components/   Piezas de presentación propias
        hooks/        Lógica extraída (useLogin, useRegister, useEntityForm, useEntityList, useEntityDelete, useSyncQueue, etc.)
    components/       Componentes visuales reutilizables entre áreas
    navigation/       Tabs y Stack del técnico
    providers/        Proveedores globales de la app
    constants/        Estados y etiquetas del dominio
    hooks/            Hooks transversales (use-color-scheme, etc.)
    api/              Cliente HTTP y cliente Supabase para sesión/perfil
    data/             SQLite, repositorios y datos locales
    session/          Sesion y proteccion de rutas
  docs/               ADRs y recursos Supabase
  assets/             Iconos y recursos de la aplicacion

../backend/           API HTTP Express independiente
```

## Arquitectura

```text
Expo Mobile
  |-- HTTP API -----------> Backend Express
  |                            |
  |                            `--> Supabase Auth, PostgreSQL, Storage
  |-- SQLite local ------> Cola de sincronizacion -> Backend
  |-- Supabase JS -------> Sesion local y lectura del perfil propio (RLS)
  `-- RouteGuard --------> Rutas protegidas del tecnico
```

El móvil usa Supabase JS para conservar la sesión y leer el perfil propio. El
resto de las operaciones de negocio pasan por la API HTTP.

## Capacidades implementadas en código

La lista describe código presente; no implica que la integración con una base o
un dispositivo real haya sido verificada:

- Autenticacion mediante backend HTTP y Supabase Auth.
- Proteccion y restauracion de sesion.
- Esquema PostgreSQL con RLS.
- Persistencia local con SQLite.
- Lectura de trabajos desde SQLite y backend.
- Registro local de llegada.
- Captura local de fotos.
- Grabación local de audio y sincronización diferida.
- CRUD de clientes, órdenes y técnicos desde la app, con formularios
  consistentes (`react-hook-form` + `Field`/`Select`) y `PATCH` que solo
  envía los campos que el usuario cambió (`formState.dirtyFields`).
- CRUD administrativo de técnicos: crear un técnico invita un usuario real de
  Supabase Auth (`auth.admin.inviteUserByEmail`); solo un perfil con
  `role = 'admin'` puede crear, modificar o desactivar técnicos, reforzado en
  backend (`requireAdmin`) y en RLS (`private.is_admin()`).
- Hooks de pantallas extraídos a `src/screens/**/hooks/`: `useLogin`,
  `useRegister`, `useEntityForm`, `useEntityList`, `useEntityDelete`,
  `useSyncQueue` y los hooks del flujo de trabajo de servicio.
- Subida diferida de evidencias mediante Storage.
- Cada operación local conserva un `event_id` UUID entre reintentos; la
  deduplicación del servidor requiere aplicar la migración 012.
- Identidad de marca (nombre "Cuadrilla", eslogan, logo con transparencia
  real, tipografía Archivo/IBM Plex Sans) aplicada en login, registro, splash
  screen e ícono monocromático de Android. Detalle en `ESTILOS.md` y
  `docs/adr/0005-identidad-marca-tipografia.md`.

Pendiente de validación manual o configuración:

- Rastreo GPS: existe consentimiento de ubicación, pero no el seguimiento ni la
  persistencia de recorridos.
- Aplicar y verificar la migración 012 (audio y deduplicación por `event_id`).
- Probar en un teléfono la grabación, carga y reintento de audio.
- Confirmar projectId, variables y credenciales del entorno EAS `preview` antes
  de compilar el APK.
- Validación manual de la captura de firma SVG en dispositivo y de su envío al
  backend.
- Pruebas de integración de rutas HTTP y validación de políticas RLS en un
  proyecto Supabase de pruebas.
- Prueba end-to-end de notificaciones push y de sincronización offline en
  dispositivos reales.
