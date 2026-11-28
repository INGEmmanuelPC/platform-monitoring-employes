# Contexto del proyecto para asistentes de IA

Lee este archivo completo antes de proponer o escribir código. Contiene
decisiones ya tomadas: no las re-litigues, no las "mejores" por tu cuenta.

## Qué es esto

App móvil para técnicos de servicio en campo (plomería, mantenimiento,
jardinería, inspecciones) en Colombia. El técnico registra su trabajo en el
celular **aunque no tenga señal**, y ese registro se convierte en un reporte
profesional para el cliente sin que nadie lo escriba a mano.

Tres roles: **técnico** (app móvil, este repo), **administrador** (panel web,
aún no existe) y **cliente final** (recibe el reporte por correo, no instala
nada).

## Antes de escribir código

Expo cambia rápido y tu conocimiento previo puede estar desactualizado.
**Consulta la documentación exacta de la versión en
https://docs.expo.dev/versions/v54.0.0/ antes de escribir código que use
cualquier módulo de Expo.** No respondas de memoria sobre APIs de Expo.

## Reglas que no se negocian

Salen del diseño de producto. Romper cualquiera de estas rompe el producto,
no solo el código.

1. **Ninguna acción del técnico puede requerir red.** Si una pantalla espera
   una respuesta del servidor para dejar avanzar al técnico, está mal diseñada.
   El trabajo de campo ocurre justo donde no hay internet.

2. **Un trabajo tiene tres estados, no uno.** Son ejes independientes que
  avanzan por separado (ver `src/constants/trabajos.ts`):
  - `EstadoTrabajo` — lo mueve el técnico, sin conexión
  - `EstadoSync` — lo mueve el sistema, según haya red
  - `EstadoReporte` — lo mueven el servidor y el administrador, solo en línea

   En una finca sin señal un trabajo está `COMPLETADO` + `SOLO_LOCAL` +
   `AUDIO_LISTO` **al mismo tiempo**. No los colapses en un solo campo.

3. **La firma del cliente no es el reporte.** El cliente firma un acta de
   conformidad sobre la evidencia que existe sin señal (horas, fotos, notas).
   El reporte redactado se genera después, en el servidor, y **solo se envía
   tras la aprobación de un administrador**. Nunca se manda texto generado
   automáticamente sin revisión humana.

4. **Máximo cinco toques por trabajo** en el camino feliz. El técnico usa la
   app cansado y de pie. Cada pantalla o confirmación extra es una razón para
   volver a WhatsApp.

5. **Nada de texto escrito directo en los componentes.** Los oficios cambian
   los nombres de las cosas ("visita" vs "servicio" vs "orden").

6. **La regla vive en el servidor; la app solo la refleja.** Toda regla de
   negocio (quién puede cancelar o cerrar, qué exige completar un trabajo, cómo
   avanza el reporte) se aplica en **tres capas que dicen lo mismo**: una función
   pura en la app, otra en el backend y triggers en Postgres, que son la defensa
   final porque la política RLS deja al técnico escribir directo a PostgREST.
   Ver ADR 0012 (reporte) y ADR 0014 (roles y foto «después»). Si cambias una
   regla, cámbiala en las tres y en sus pruebas.

## Stack — fijo, no proponer alternativas

| Capa | Elección | Nota |
|---|---|---|
| App móvil | Expo SDK 54 + expo-router | TypeScript estricto, rutas por archivos |
| Estilos | NativeWind v5 + Tailwind v4 | Ya instalado y funcionando |
| BD local | `expo-sqlite` con SQL explícito | **Sin ORM a propósito**: el núcleo de sincronización necesita control directo de las transacciones |
| Backend | Node.js + Express | API HTTP; Supabase detrás para Postgres, auth, RLS y storage |
| Panel admin | Next.js + Tailwind | Aún no empieza |
| Estado en móvil | Zustand | **No React Query**: la fuente de verdad es SQLite, no un caché de red |
| Transcripción | Servicio de STT aparte | La API de Claude **no recibe audio**: primero se transcribe, después se redacta |

Descartados con razón: Firebase (sync offline es caja negra), WatermelonDB /
PowerSync (se llevan el aprendizaje y complican Expo Go), ORM en el celular.

## Límites de Expo Go — verificados, no asumidos

El equipo desarrolla en **Expo Go**, y eso bloquea cosas:

| Capacidad | Expo Go | Consecuencia |
|---|---|---|
| `expo-sqlite`, cámara, ubicación en primer plano | Sí | Todo el núcleo funciona |
| **Notificaciones push remotas** | **No** (Android, desde SDK 53) | En Expo Go el técnico no recibe push: abre la app y ella sincroniza. El push solo llega en un APK (ADR 0009). |
| **Ubicación en segundo plano** | **No** | No hay rastreo continuo. Se capturan coordenadas **por evento**: llegada y salida. |
| Tareas en segundo plano | **No** en Expo Go | Solo un APK o development build. La sincronización automática vive en primer plano (red + `AppState`) y la tarea de fondo es un respaldo (ADR 0013) |

**Rastreo en vivo:** no lo propongas, no funciona en el entorno actual.
**Push remoto:** implementado en el ADR 0009 y desactivado a propósito en Expo Go
de Android. Solo funciona en un APK/development build con FCM configurado.

## Estado actual del código

Ya existe:

- Navegación completa del técnico:
  - `app/(tecnico)/` — pestañas: Hoy, Historial, Cuenta
  - `app/trabajo/[id]/` — Stack del flujo: llegada, evidencia, dictado, firma
  - `app/crud/` — listado, alta y detalle de técnicos, clientes y órdenes
- `src/constants/trabajos.ts` — los tres ejes de estado + datos de ejemplo
- `src/components/` — reutilizables: `Button`, `Field`, `Select`, `BrandHeader`,
  `ErrorBanner`, `EmptyState`, `IndicadorSync`, `IconSymbol`
- `src/screens/` — una carpeta por área (`auth`, `tecnico`, `trabajo`,
  `cuenta`, `crud`); cada pantalla y sus piezas propias en `components/`
- `src/navigation/` y `src/providers/` — navegadores y proveedores globales
- NativeWind v5 configurado y verificado en dispositivo

Además de lo anterior ya existe:

- SQLite como fuente de verdad, cola de sincronización transaccional y backend HTTP.
- **Máquina de estados** de los tres ejes en funciones puras (`src/domain/`), con
  pruebas, y la misma regla en el backend y en Postgres (ADR 0012 y 0014).
- **Flujo completo del técnico:** voy en camino, llegada, fotos antes y después,
  nota, y **lienzo de firma real** (SVG).
- **Roles:** el técnico solo avanza el flujo de campo; cancelar y cerrar son del
  administrador, que también puede ejecutar trabajos (ADR 0014).
- **Eje del reporte sin IA:** el admin redacta, aprueba y cierra desde la pantalla
  `trabajo/[id]/revision` (ADR 0012).
- **Sincronización automática** al volver la red o a primer plano, con candado
  único y backoff (ADR 0013). Toda sincronización pasa por `src/data/sync-runner.ts`;
  no llames a `processSyncQueue` directamente.
- **Cancelar con motivo** (admin, requiere red) desde el detalle del trabajo.
- **Consentimiento de ubicación** una vez por cuenta (ADR 0011), todavía sin GPS.
- **Notificaciones push** en código (ADR 0009); falta la infraestructura del APK.

Aún no existe: **nota de voz real**, `event_id` para idempotencia, rastreo GPS,
PDF del reporte, panel web de administrador.

Los estados y etiquetas de `src/constants/trabajos.ts` son contratos de dominio; los
datos de trabajos viven en SQLite y se refrescan desde el backend HTTP.

## Dónde va cada cosa (ADR 0007)

- **`app/` solo define rutas.** Cada archivo importa una pantalla de
  `src/screens/` o un navegador de `src/navigation/` y la renderiza. Sin
  estado, sin lógica y sin JSX de interfaz. Se permite configuración de
  enrutamiento (`unstable_settings`, `Stack.Screen`).
- **`src/screens/<área>/`** — la pantalla completa. Si crece, sus piezas viven en:
  - `src/screens/<área>/components/` — presentación (tarjetas, campos de formulario, etc.)
  - `src/screens/<área>/hooks/` — lógica extraída (estado, efectos, APIs, validaciones)
  Cada una con una sola responsabilidad. Ejemplos: `useLogin`, `useEntityForm`, `useEntityList`.
- **`src/components/`** — solo piezas reutilizables entre áreas, sin conocer
  una pantalla concreta. Si una pieza solo la usa una pantalla, va en el
  `components/` de esa área.
- **`src/navigation/`** — `Tabs` y `Stack` del técnico; **`src/providers/`** —
  proveedores globales (`AppProviders`).
- **`src/hooks/`** — hooks transversales, no ligados a una pantalla concreta.
  Ejemplos: `use-color-scheme`, `useAuth`.
- Los alias de `tsconfig.json` (`@/components`, `@/constants`, `@/hooks`,
  `@/src`) no cambian. Para pantallas usa `@/src/screens/...`.

## Trampas ya conocidas — no las "arregles"

- **`overrides.react-native-css.lightningcss` está fijado en `1.30.1` a
  propósito.** Subirlo rompe el bundle nativo con
  `failed to deserialize; expected an object-like struct named Specifier`.
  `@tailwindcss/node` necesita su propio `1.32.0`, por eso el override está
  acotado a `react-native-css` y no es global. Ya pasó una vez; no lo repitas.

- **Verificar en web no basta.** NativeWind usa PostCSS en web y un compilador
  distinto en nativo. Un cambio de estilos o de dependencias hay que probarlo
  con `npx expo export --platform android` o en un dispositivo real.

- **`typedRoutes` está activo.** Al agregar o mover rutas hay que arrancar el
  servidor una vez para regenerar los tipos, o el chequeo de tipos falla con
  rutas fantasma.

- **`../backend/tsconfig.json` es autónomo a propósito.** No extiende
  `expo/tsconfig.base` ni incluye `nativewind-env.d.ts`. El backend es Node con
  `moduleResolution: NodeNext`, no React Native: la base de Expo le mete `jsx`,
  tipos del DOM y `moduleResolution: bundler`. Los módulos son hermanos y cada
  uno instala y valida sus propias dependencias.

- **El backend está en `../backend/`, fuera del proyecto Expo.** Ejecuta
  `npx tsc --noEmit` desde `mobile/` para la app y `npm run typecheck` desde
  `backend/` para el servidor.

- **Un `.d.ts` generado dentro de `../backend/` es basura, bórralo.** Herramientas
  de la app (NativeWind entre ellas) generan archivos si alguien las corre desde
  esa carpeta. No van versionados y no le sirven a un servidor Express.

- **De `@expo-google-fonts/*`, importa siempre por subruta de peso, nunca del
  paquete raíz.** `import { X } from "@expo-google-fonts/archivo"` empaqueta
  las **18** variantes de esa familia (cada una es un `require()` en el mismo
  `index.js`), aunque solo uses una. `import { X } from
  "@expo-google-fonts/archivo/700Bold"` empaqueta solo esa. Verificado con
  `npx expo export --platform android`: el barrel se llevaba ~5.3 MB de fuentes
  sin usar al `dist/`; por subruta, ~560 KB. Los pesos que carga la app viven en
  `src/constants/fonts.ts` y se registran en `app/_layout.tsx`.

- **En Windows con WSL2, el QR de Expo Go que se queda cargando para siempre
  casi nunca es un bug de la app.** Antes de tocar código, revisa en este
  orden:
  1. ¿El backend sigue corriendo? (`ss -ltn | grep :3000`). Reiniciar WSL
     (`wsl --shutdown`), cerrar la terminal o que el equipo se suspenda mata
     todos los procesos de dentro, backend incluido.
  2. ¿`EXPO_PUBLIC_API_URL` en `.env.local` tiene la IP **de ahora**? Cambia
     en cada red distinta. Verifica con `ip -4 addr show | grep inet` y, si
     no coincide, corrige y reinicia Expo con `-c` (sin eso sirve el bundle
     viejo con la IP anterior incrustada).
  3. ¿El firewall de Windows bloquea la entrada? Si la red aparece como
     "Pública" (`Get-NetConnectionProfile` en PowerShell), su política por
     defecto es `BlockInbound`. Hace falta una regla explícita por puerto —
     una regla para "node.exe" no sirve porque no cubre lo que corre dentro
     de WSL2:
     ```powershell
     netsh advfirewall firewall add rule name="Metro 8081" dir=in action=allow protocol=TCP localport=8081 profile=any
     netsh advfirewall firewall add rule name="Backend API 3000" dir=in action=allow protocol=TCP localport=3000 profile=any
     ```
  4. Antes de escanear el QR, prueba desde el navegador del celular
     `http://<IP>:3000/health`. Si eso también da timeout, el problema es de
     red (firewall o router), no de Expo — no pierdas tiempo mirando el código.

## Cómo trabajamos

- Toda decisión de arquitectura se escribe como ADR en `docs/adr/`
  (contexto, decisión, alternativas, consecuencias). Si vas a tomar una
  decisión que afecte a otros, escribe el ADR.
- Una tarea está terminada cuando: pasa `npx tsc --noEmit` y `npx expo lint`,
  tiene prueba automática si tocó sincronización o transiciones de estado,
  **se probó en modo avión** si toca el flujo del técnico, y otra persona
  revisó el PR.
- La lógica de sincronización y de transiciones debe ser código puro,
  testeable sin levantar la app.
- Cada migración SQL nueva va numerada en `docs/supabase/`, es re-ejecutable y se
  registra en `docs/supabase/README.md`. Las pruebas se corren con
  `npm test` (patrón `tests/*.test.mjs`, sin listas manuales).

## Prioridad actual

**Entrega del MVP: 5 de diciembre de 2026** (el cierre real es el viernes 4).
La definición de terminado es: un técnico, sin señal, marca «voy en camino»,
llega, toma una foto, graba una nota de voz, el cliente firma y el trabajo queda
`COMPLETADO`; al volver la red se sincroniza sin duplicados y el admin, desde la
misma app, lo aprueba y lo cierra.

**Pendientes conocidos:** nota de voz real, `event_id` para idempotencia,
seguimiento GPS, PDF del reporte, panel web y validación de los flujos en un
dispositivo. Comprueba el código, README y ADR vigentes antes de escoger una
tarea; no asumas que existe un plan de trabajo central versionado.

Si algo no es necesario para esa definición de terminado, no entra todavía.
