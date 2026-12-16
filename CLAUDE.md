# Proyecto: Kaiten, explorador de anime y manga (portfolio de Luciano)

## Contexto
Proyecto 2 de 7 del portfolio de Luciano Piancatelli (Web Developer & Automation Specialist, Buenos Aires). El proyecto 1 fue la landing del taller mecánico (`D:\Dev\Taller`). El 3 es un tracker en Laravel + MySQL, que se diferencia de este con login, lista en cualquier dispositivo, estadísticas con SQL y juegos.

La app busca anime y manga en AniList, muestra el detalle de cada título y lleva un catálogo personal con estado y puntaje guardado en el navegador.

- Diseño: `docs/superpowers/specs/2026-12-04-anime-explorer-design.md`
- Rediseño (Kaiten): `docs/superpowers/specs/2026-12-16-kaiten-redesign.md`
- Plan: `docs/superpowers/plans/2026-12-04-anime-explorer.md`

## Cómo trabajamos
- Respondé en español rioplatense (voseo), directo y cálido.
- Claude escribe el código, por decisión de Luciano. El porqué de cada decisión que no sea obvia va en el cuerpo del commit y en la sección "Decisiones" del README, para que Luciano pueda explicarlo en una entrevista.
- Luciano revisa cada bloque terminado antes del siguiente.
- Hacé lo mínimo que resuelve el problema. Sin dependencias ni capas "por si acaso".
- Nombres y comentarios del código en inglés; interfaz y README en español.
- No incluyas datos personales de Luciano (teléfono, dirección, fecha de nacimiento, mails) en código, commits ni README.
- Commits chicos con Conventional Commits.

## Stack
Vite, React, JavaScript (sin TypeScript), Tailwind CSS v4 (`@tailwindcss/vite`), React Router (`createBrowserRouter`), Vitest para las funciones puras. Deploy en Netlify (`public/_redirects` para las rutas).

## Reglas
- **API:** AniList GraphQL `https://graphql.anilist.co`, sin clave. El límite es de 90 consultas por minuto y puede bajar a 30.
- **Contenido para adultos:** todas las consultas usan `isAdult: false` y `genre_not_in: ["Ecchi"]`. Los géneros "Ecchi" y "Hentai" no aparecen en el filtro.
- **Búsqueda:**
  - Debounce de ~400 ms y búsqueda solo a partir de 2 caracteres.
  - Cada búsqueda nueva cancela la anterior con `AbortController`.
  - Caché en memoria (`Map`).
  - No se reintenta en automático.
- **URL:** es la fuente de verdad de la búsqueda, los filtros y la página (`?q=&type=&genre=&format=&year=&page=`).
- **Sinopsis:** se renderiza como texto, sin etiquetas. Nunca usar `dangerouslySetInnerHTML`.
- **Catálogo en localStorage:**
  - Clave `anime-explorer:library:v1`.
  - Estados `PLANNING`, `CURRENT`, `COMPLETED` y `DROPPED`. `CURRENT` se muestra como "Viendo" en anime y "Leyendo" en manga.
  - Puntaje `null` o un entero de 1 a 10.
  - "Me gustaron" es un filtro de puntaje 8 o más; no se guarda.
- **Accesibilidad:**
  - Navegación completa por teclado y foco visible.
  - Etiquetas en todos los campos y `alt` en las portadas.
  - Región `aria-live` (`useAnnounce`) para anunciar resultados y errores.
  - Se respeta `prefers-reduced-motion`.
  - Contraste de 4.5:1 o más.
- **Colores y tipografías:** van solo como tokens `@theme` en `src/index.css`. La identidad visual es la del rediseño Kaiten: cinta, platos y un color por estado, siempre con su palabra.
- **Seguridad:** sin claves ni credenciales en el repositorio.

## Comandos
- `npm run dev`: servidor de desarrollo (puerto 5173).
- `npm test`: tests con Vitest.
- `npm run build`: build de producción en `dist/`.

## Definición de terminado
- Demo en Netlify funcionando en celular.
- Repo limpio con commits chicos.
- README completo: problema, solución, stack, decisiones, alcance, capturas y atribución a AniList.
- Lighthouse medido y anotado (meta 90+ en las cuatro categorías).
- Estados de carga, vacío, error y 429 resueltos.
