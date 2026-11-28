# Cuadrilla

Aplicación móvil para organizar órdenes de trabajo y registrar el trabajo de
técnicos de campo. El repositorio contiene una app Expo/React Native y una API
Express; Supabase proporciona autenticación, PostgreSQL con RLS y almacenamiento
privado de evidencias. La app conserva datos y operaciones pendientes en SQLite
para poder trabajar con conectividad intermitente.

## Módulos

- [`mobile/README.md`](mobile/README.md): instalación, configuración, pantallas,
  sincronización, notificaciones y validación de la app.
- [`backend/README.md`](backend/README.md): API, variables de entorno, roles y
  pruebas del servidor.
- [`mobile/docs/supabase/README.md`](mobile/docs/supabase/README.md): orden de
  migraciones y comprobaciones de base de datos.
- [`mobile/docs/adr/`](mobile/docs/adr/): decisiones de arquitectura vigentes.
- [`mobile/docs/entrega-tecnicos-campo.md`](mobile/docs/entrega-tecnicos-campo.md):
  registro histórico de auditoría, no sustituto de una validación actual.
- [`postman/README.md`](postman/README.md): colección HTTP, fixtures y límites
  de las pruebas de integración manuales.

No se versiona un checklist ni un plan académico central. Usa los README y ADR
como documentación técnica, y confirma con el equipo cualquier alcance o estado
de entrega antes de presentarlo como vigente.

## Requisitos

- Node.js LTS y npm.
- Un proyecto Supabase configurado con las migraciones del repositorio.
- Expo Go compatible con Expo SDK 54 o un development build para las funciones
  nativas que Expo Go no incluye. El push remoto requiere un build nativo.

## Ejecución local

Instala y configura cada módulo por separado. Desde la raíz del repositorio:

```powershell
Set-Location .\backend
Copy-Item .env.example .env
npm ci
# Completa backend/.env; no pongas la service_role en mobile/.
npm run dev
```

En otra terminal:

```powershell
Set-Location .\mobile
Copy-Item .env.example .env.local
npm ci
# Completa mobile/.env.local con las variables EXPO_PUBLIC_*.
npm start
```

Para un teléfono físico, `EXPO_PUBLIC_API_URL` debe apuntar a la IP LAN del
computador durante desarrollo, no a `localhost`. La app usa la URL pública HTTPS
del backend en un build distribuido. No versionar `.env`, `.env.local`, claves
privadas ni credenciales.

Sigue [`mobile/docs/supabase/README.md`](mobile/docs/supabase/README.md) para
crear una base nueva o actualizar una existente; aplica las migraciones en el
orden que allí se indica.

## Pruebas y APK

Ejecuta cada comando desde su carpeta de módulo:

```powershell
# mobile/
npm test
npm run lint
npx tsc --noEmit
npx expo install --check
npx expo export --platform android

# backend/
npm test
npm run typecheck
```

Para crear el APK Android interno configurado en `mobile/eas.json`, usa una
cuenta con acceso al proyecto EAS y ejecuta:

```powershell
Set-Location .\mobile
npx eas-cli build --profile preview --platform android
```

La compilación local de exportación no sustituye la compilación EAS ni las
pruebas en un dispositivo real. La recepción push requiere configurar EAS,
Firebase y el backend para el proyecto correcto; los pasos locales y las
variables se describen en `mobile/README.md`. No publiques credenciales ni
variables operativas en documentación académica.
