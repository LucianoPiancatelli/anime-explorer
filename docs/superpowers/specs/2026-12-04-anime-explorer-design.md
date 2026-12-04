# Diseño: Explorador de anime y manga (proyecto 2 del portfolio)

Fecha: 4/12/2026 · Semana prevista: 7/12 a 13/12/2026

## Intención

Proyecto 2 de 7 del portfolio de Luciano. Es una app en React para buscar anime y manga, ver su detalle y llevar un catálogo personal con estado y puntaje.

Tiene que demostrar frontend que consume una API: debounce, cancelación de búsquedas, filtros, estados de carga, vacío y error, y persistencia en el navegador. Luciano tiene que poder explicar cada decisión en una entrevista.

El catálogo sale de cómo Luciano usaría la app como fan: registrar lo que vio, dropeó o tiene planeado, ponerle puntaje y ver los relacionados, el autor, los géneros y la sinopsis.

## Objetivos

- Buscar anime o manga por título, con debounce, y cancelar la búsqueda anterior si llega una nueva.
- Filtrar por tipo (anime o manga), género, formato y año.
- Ver el detalle: portada, título, sinopsis, autor, géneros, formato, año y relacionados (cada relacionado abre su propio detalle).
- Catálogo personal ("Mi lista"):
  - Estados: Planeado, Viendo/Leyendo, Completado y Dropeado. "Viendo" se muestra en anime y "Leyendo" en manga; internamente es el mismo estado.
  - Puntaje de 1 a 10, entero y opcional.
  - "Me gustaron" no es un estado guardado: es un filtro de puntaje 8 o más.
  - Se agrega, edita y quita desde el detalle y desde Mi lista.
- Estados de carga, vacío, error y límite de consultas (429) resueltos con mensajes claros.
- Deploy en Netlify, funcionando en celular.

## No objetivos

- Login, cuentas o sincronización entre dispositivos (es el terreno del proyecto 3).
- Estadísticas, listas públicas, exportar o importar la lista.
- Recomendaciones, reseñas o comentarios.
- Juegos.
- TypeScript y librerías de manejo de datos (TanStack Query, Redux).

## Anti-objetivos (cosas que lo harían fracasar aunque funcione)

- Que no se termine y publique en la semana por haber sumado funciones.
- Que choque con el límite de AniList en el uso normal de la demo.
- Que muestre contenido para adultos en una demo pública de portfolio.
- Que inserte HTML que viene de la API sin sanitizar.

## Restricciones

- **API:** AniList GraphQL (`https://graphql.anilist.co`), sin clave. El límite documentado es de 90 consultas por minuto y puede bajar a 30 en momentos de degradación. Es gratis para uso no comercial.
- **Stack:** Vite, React, JavaScript y Tailwind CSS v4 (con `@tailwindcss/vite`), más React Router.
- **Repo:** carpeta y repo propios en `D:\Dev\anime-explorer`, con Conventional Commits y commits chicos.
- **Idioma:** código y comentarios en inglés, interfaz y README en español.
- **Seguridad:** sin claves ni credenciales en el repo (esta API no las necesita).
- **Checklist de calidad del plan:**
  - Lighthouse 90+.
  - HTML semántico, foco visible, contraste 4.5:1, `alt` en las imágenes y etiquetas en los formularios.
  - Estados de carga, vacío y error.
  - README con el problema, la solución, el stack, las decisiones y capturas.
  - Atribución a AniList.
- **Datos personales:** sin datos personales de Luciano en el código, los commits ni el README.

## Enfoques considerados

### API

| Opción | A favor | En contra |
|---|---|---|
| **AniList (elegida)** | Una sola consulta GraphQL trae el detalle con sinopsis, autor, géneros y relacionados. Anime y manga tienen el mismo esquema. | Hay que aprender la sintaxis de GraphQL y el límite puede bajar a 30 por minuto. |
| Jikan (REST sobre MyAnimeList) | REST, más conocido. | El detalle, los relacionados y el staff son endpoints separados, así que serían 3 consultas por detalle con un límite de ~3 por segundo. |

### Cómo se traen los datos

| Opción | A favor | En contra |
|---|---|---|
| **`fetch` con hook propio (elegida)** | Cero dependencias y muestra que entiende debounce, cancelación con `AbortController`, caché y errores. | Hay que escribir más código a mano. |
| TanStack Query | Estándar de la industria, con caché y reintentos resueltos. | Esconde justamente lo que el proyecto quiere demostrar. Se menciona en el README como próximo paso. |

### Dónde vive el catálogo personal

Luciano decidió que esté en este proyecto, con localStorage. El consejo de asesores recomendaba dejarlo para el proyecto 3. Para que los dos no se vean iguales, el proyecto 3 se diferencia con lo que localStorage no puede hacer: login, la lista en cualquier dispositivo, estadísticas con SQL y juegos.

## Decisiones tomadas

### Pantallas y rutas (React Router)

| Ruta | Pantalla |
|---|---|
| `/` | **Explorar.** Buscador, selector anime/manga, filtros y grilla de resultados. Sin texto de búsqueda muestra los títulos en tendencia del tipo elegido. Tiene un botón "Cargar más" (paginación de AniList con `pageInfo.hasNextPage`). |
| `/anime/:id` y `/manga/:id` | **Detalle.** Datos completos, relacionados y el control de catálogo (estado y puntaje). |
| `/mi-lista` | **Mi lista.** Pestañas por estado más "Me gustaron" (puntaje 8 o más), filtro por tipo y orden por última modificación. |
| `*` | 404 con un enlace a Explorar. |

- El texto de búsqueda, los filtros y la página van en los parámetros de la URL (`?q=&type=&genre=&format=&year=&page=`). Así un enlace reproduce la búsqueda y el botón Atrás funciona.
- Netlify necesita `public/_redirects` con `/* /index.html 200` para que las rutas funcionen al recargar.

### Búsqueda y consultas

- La búsqueda espera unos 400 ms (debounce) antes de consultar, y solo busca a partir de 2 caracteres.
- Cada búsqueda nueva cancela la anterior con `AbortController`.
- Hay una caché en memoria (`Map`) con clave consulta + variables, para no repetir pedidos en la misma sesión.
- Todas las consultas (búsqueda, tendencias y detalle) usan `isAdult: false` y `genre_not_in: ["Ecchi"]`. "Ecchi" tampoco aparece en el filtro de géneros. Si se abre por URL el detalle de un título que no pasa ese criterio, se muestra como "no disponible". *(Criterio decidido en la revisión: es una demo pública de portfolio y la home muestra tendencias sin filtrar.)*
- Ante un 429 se muestra un mensaje del tipo "Hiciste muchas búsquedas seguidas, probá de nuevo en X segundos", usando el encabezado `Retry-After` si viene. No se reintenta en automático.
  - Si el navegador no deja leer el 429 (por CORS, `fetch` falla como error de red), se muestra el error genérico con el botón de reintentar.
  - No hay un limitador propio en el cliente: el debounce y la caché alcanzan. El lunes se verifica contra la API real cómo llega un 429. *(Decidido en la revisión.)*
- **Volver desde el detalle conserva la búsqueda.** "Cargar más" actualiza `page` en la URL con `replace`, así no suma entradas al historial. Al volver, el hook reconstruye las páginas 1 a N desde la caché en memoria, que es un `Map` a nivel de módulo y sobrevive al cambio de ruta. Se usa el router de datos (`createBrowserRouter`) con `<ScrollRestoration />` para recuperar el scroll. *(Decidido en la revisión.)*
- Los errores de red y los errores de GraphQL (`errors` en la respuesta) se muestran con un botón de reintentar.

### Datos del detalle

- La sinopsis se pide como texto (`description(asHtml: false)`). Se le quitan las etiquetas y se renderiza como texto. Nunca se usa `dangerouslySetInnerHTML`.
- **Autor:**
  - Manga: el staff con rol "Story & Art", "Story" u "Original Creator".
  - Anime: el estudio principal (`studios(isMain: true)`) y, si existe, el staff con rol "Original Creator".
- **Relacionados:** `relations.edges` con el tipo de relación traducido (secuela, precuela, adaptación, etc.), portada y título. Cada uno enlaza a su propio detalle.
- **Título:** se muestra `title.english` y, si no existe, `title.romaji`.

### Catálogo en localStorage

- Se guarda bajo una sola clave versionada: `anime-explorer:library:v1`.
- Es un objeto indexado por id de AniList. Los ids son únicos entre anime y manga.
- Cada entrada guarda `{ id, type, title, coverUrl, format, status, score, updatedAt }`. Mi lista se muestra con esos datos, sin consultar a la API.
- Los estados internos son `PLANNING`, `CURRENT`, `COMPLETED` y `DROPPED`. La etiqueta de `CURRENT` depende del tipo.
- El puntaje es `null` o un entero de 1 a 10.
- La lógica del catálogo (agregar, editar, quitar, filtrar y "me gustaron") va en funciones puras, separadas del hook `useLibrary` y de la interfaz. Así se puede probar y explicar.
- Si lo guardado no se puede leer (JSON roto), se arranca con la lista vacía sin romper la app.

### Accesibilidad

- Navegación completa por teclado y foco visible.
- Etiquetas en todos los campos.
- `alt` con el título en las portadas.
- Una región `aria-live` anuncia la cantidad de resultados y los errores.
- Se respeta `prefers-reduced-motion`.
- Contraste mínimo de 4.5:1, verificado antes de usar cada combinación.

### Regla de corte

- Si el **miércoles 9/12** no están publicadas en Netlify la búsqueda y el detalle, se recortan en este orden: primero el filtro por año, después el filtro por formato y por último "Cargar más".
- El catálogo y los estados de error no se recortan.
- Nada nuevo entra a la semana. Lo que surja va a una lista de "Próximos pasos" en el README.

### Plan de la semana (orientativo)

- **Lunes:** probar consultas en el explorador de AniList, definir pantallas (wireframe móvil y escritorio) e inicializar el proyecto.
- **Martes y miércoles:** búsqueda, filtros y detalle. Primer deploy.
- **Jueves:** catálogo y Mi lista.
- **Viernes a domingo:** estados de error y 429, responsive, accesibilidad, Lighthouse y README con capturas.

## Quién lo construye

Claude escribe todo el código. Luciano decidió no escribir partes a mano en este proyecto.

Para que igual pueda defender el proyecto en una entrevista:
- Cada commit explica en el cuerpo el porqué de lo que hace, cuando no es obvio.
- La sección "Decisiones" del README explica en una o dos frases cada pieza que suele preguntarse: debounce, `AbortController`, caché, manejo del 429, el catálogo como funciones puras y "me gustaron" derivado del puntaje.
- Luciano revisa cada bloque terminado antes de pasar al siguiente.

## Lo que queda a criterio de quien construya

- La estructura de carpetas y los nombres de componentes y hooks.
- El valor exacto del debounce (entre 300 y 500 ms) y la cantidad de resultados por página.
- La lista de géneros: se puede pedir con `GenreCollection` o fijar en el código.
- Los formatos que se ofrecen en el filtro según el tipo elegido.
- Cómo se ve el control de puntaje (select, estrellas o botones), siempre que sea accesible con teclado.
- Si se suman tests unitarios con Vitest para las funciones puras del catálogo. Se recomienda, porque cuesta poco y suma en una entrevista.

## Abierto para Luciano (antes o durante el lunes)

- La identidad visual (paleta, tipografías, modo oscuro o claro). Se define en Figma el lunes, verificando el contraste.
- El nombre visible de la app, si no es "Explorador de anime y manga".
