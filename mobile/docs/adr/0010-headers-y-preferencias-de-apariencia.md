# ADR 0010: Headers operativos y tema claro fijo

## Contexto

Las pantallas CRUD no tenían un encabezado visual propio porque el stack raíz
oculta los headers de Expo Router. El stack de trabajo usaba títulos genéricos
que no expresaban el contexto de una orden de servicio. La alternancia entre
temas causaba inconsistencias visuales, por lo que la aplicación usa ahora un
tema claro fijo.

## Decisión

- Se crea `ScreenHeader`, un encabezado reutilizable con regreso accesible,
  etiqueta técnica, título y subtítulo truncable.
- Las pantallas CRUD usan el encabezado dentro de su composición para evitar
  breadcrumbs largos y conservar el control de regreso.
- `TrabajoStack` mantiene el header nativo, pero usa títulos operativos,
  superficie del sistema visual y el texto de regreso `Atrás`.
- La paleta clara de `DESIGN` es la única paleta activa.
- Expo, React Navigation, la barra de estado, el teclado y los estilos base web
  se configuran para usar apariencia clara.
- No se ofrece selector de apariencia ni se persiste una preferencia de tema.

## Consecuencias

Los headers mantienen la navegación existente, pero eliminan rutas visuales
redundantes. Toda la aplicación comparte los mismos tokens claros; las pantallas
que incorporen colores literales en el futuro deben migrarlos a `DESIGN`.
