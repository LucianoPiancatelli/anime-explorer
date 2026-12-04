# Explorador de anime y manga

Buscador de anime y manga con catálogo personal. Buscás un título, mirás su detalle (sinopsis, autor, géneros y relacionados) y lo guardás en tu lista con estado y puntaje.

- **Demo:** https://anime-explorer-lp.netlify.app
- **Datos:** [AniList](https://anilist.co) (API GraphQL pública)

Proyecto 2 de mi portfolio. Lo que tiene que mostrar: frontend que consume una API, con búsqueda con debounce, cancelación de pedidos, filtros, estados de carga, vacío y error, y datos persistidos en el navegador.

| Explorar | Detalle | Mi lista (celular) |
|---|---|---|
| ![Búsqueda de "frieren" con resultados](docs/screenshots/explorar-escritorio.jpg) | ![Detalle de Frieren con estado y puntaje](docs/screenshots/detalle-escritorio.jpg) | ![Mi lista en un celular](docs/screenshots/mi-lista-celular.jpg) |

## El problema

Como fan quiero dos cosas en un solo lugar:
- Encontrar rápido un anime o un manga y ver de qué trata, quién lo hizo y qué secuelas o adaptaciones tiene.
- Llevar mi propia lista: qué vi, qué estoy viendo, qué dejé y qué tengo pendiente, con un puntaje.

## La solución

- **Explorar:**
  - Busca mientras escribís, con filtros por tipo, género, formato y año.
  - Sin texto de búsqueda, muestra lo que está en tendencia.
  - "Cargar más" suma páginas.
- **Detalle:**
  - Portada, sinopsis, formato, año, episodios o capítulos, géneros, autor y relacionados.
  - Desde ahí guardás el título en tu lista.
- **Mi lista:**
  - Pestañas por estado (Planeado, Viendo/Leyendo, Completado, Dropeado) y "Me gustaron" (puntaje 8 o más).
  - Filtro por anime o manga y edición en la misma lista.
- **La URL guarda la búsqueda, los filtros, la página y la pestaña.** Podés compartir un enlace, recargar o volver con Atrás y quedás en el mismo lugar, con el mismo scroll.

## Stack

- React 19, con Vite como empaquetador.
- JavaScript, sin TypeScript.
- Tailwind CSS v4.
- React Router (data router).
- Vitest para los tests.
- Netlify para el deploy, conectado al repo.

## Decisiones

**AniList y no Jikan.** AniList es GraphQL: una sola consulta trae el detalle con sinopsis, autor, géneros y relacionados. Con Jikan (REST) eran tres pedidos por detalle, con un límite de unos 3 por segundo.

**Hook propio con `fetch` y no TanStack Query.** El proyecto existe para mostrar que entiendo el debounce, la cancelación, la caché y el manejo de errores. Una librería los resolvería sin que se vean. Si el proyecto creciera, TanStack Query sería el siguiente paso.

**Debounce de 400 ms.** La búsqueda se manda cuando dejás de escribir, y solo a partir de 2 caracteres. Escribir "frieren" hace 1 pedido, no 7. Con AniList limitado a 30 pedidos por minuto, esto marca la diferencia (ver más abajo).

**Filtros que esperan un momento antes de consultar.** En Windows, cada flecha sobre un `<select>` con foco cuenta como un cambio. Recorrer los años con el teclado mandaba un pedido por año. Ahora, cuando cambia un filtro, la consulta espera 350 ms: seis cambios rápidos se convierten en un solo pedido. Además, la página de la URL tiene un tope de 10, para que un enlace con `?page=40` no gaste el límite de AniList de una sola vez.

**`AbortController`.** Cada búsqueda nueva cancela la anterior. Así una respuesta vieja que llega tarde no pisa a la nueva. Los pedidos cancelados no se muestran como error.

**Caché en memoria.** Un `Map` a nivel de módulo guarda cada respuesta exitosa, y los errores no se guardan para que se puedan reintentar. Como la caché sobrevive al cambio de pantalla, volver desde un detalle no repite pedidos. Además se lee de forma sincrónica durante el render: así la lista ya está dibujada cuando el router restaura el scroll.

**Errores con tipo.** Cada falla se convierte en un `AniListError` con un `kind`: `rate-limit`, `not-found`, `graphql`, `http` o `network`. La interfaz elige el mensaje según ese campo.

**El 429 (demasiados pedidos) sin `Retry-After`.** Probé la API real: el 429 se puede leer desde el navegador, pero la configuración de CORS de AniList esconde `Retry-After`. Sí expone `X-RateLimit-Reset`, así que con eso calculo cuántos segundos faltan. No reintento en automático: el mensaje te dice cuánto esperar y hay un botón "Reintentar".

**El catálogo como funciones puras.** Agregar, editar, quitar, filtrar y leer lo guardado (`src/lib/library.js`) no dependen de React ni del navegador, así que se testean solos. Un único store compartido (`useSyncExternalStore`) conecta esas funciones con `localStorage`. Así las tarjetas, el detalle y Mi lista ven siempre lo mismo, y otras pestañas se sincronizan.

**Cambios hechos en otras pestañas.** Mientras ninguna pantalla mira la lista, el store relee `localStorage` antes de usarla. Si no lo hiciera, guardar desde una copia vieja borraría lo que agregaste en otra pestaña.

**En Mi lista, las filas no se mueven mientras editás.** Qué filas se ven y en qué orden queda fijo hasta que cambiás de pestaña o de tipo. Si no, cada flecha sobre el estado movía o escondía la fila y el foco se perdía. Para quitar un título hay que usar el botón: el estado ya no tiene la opción "Sin agregar", así que pasar por ahí con las flechas no borra nada.

**"Me gustaron" se calcula a partir del puntaje.** No es un dato guardado aparte, así nunca puede contradecir al puntaje.

**Clave versionada en `localStorage`** (`anime-explorer:library:v1`). Si cambia la forma de los datos, una v2 puede migrar desde la v1. Leer lo guardado nunca rompe la app: un JSON roto o datos ajenos dan una lista vacía o parcial.

**Mi lista no llama a la API.** Cada entrada guarda lo mínimo para mostrarse: título, portada, tipo y formato.

**Filtro de contenido para adultos.** Es una demo pública, así que todas las consultas usan `isAdult: false` y excluyen el género Ecchi. Un título filtrado se ve como "no disponible", igual que uno que no existe.

**La sinopsis como texto.** AniList la manda con etiquetas HTML. Las quito y la muestro como texto, sin `dangerouslySetInnerHTML`, para no inyectar HTML ajeno en la página.

**Accesibilidad:**
- Se navega todo con teclado, con foco visible.
- Todos los campos tienen etiqueta.
- Una región `aria-live` anuncia cuántos resultados hay, los errores y lo que guardás.
- Si una edición saca un título de la pestaña actual, el foco pasa al título de la página en vez de perderse.
- Se respeta `prefers-reduced-motion`.
- Los colores están verificados en 6.4:1 o más.

## Lo que aprendí de la API

Lo probé el 4/12/2026 ([notas completas](docs/api-notes.md)):
- **El límite real era de 30 pedidos por minuto,** no los 90 de la documentación, porque AniList está en modo degradado.
- **El staff llega sin ordenar.** Para que aparezca el autor hay que pedirlo ordenado por relevancia.
- **En anime, el autor del original figura como "Original Story" u "Original Creator".**

## Alcance

**Queda afuera a propósito:**
- Login.
- Sincronización entre dispositivos.
- Estadísticas.
- Exportar o importar la lista.

Eso le corresponde al proyecto 3 del portfolio, un tracker con Laravel y MySQL, donde tiene sentido tener un backend.

## Próximos pasos

- Migrar la capa de datos a TanStack Query y comparar.
- Exportar e importar la lista en JSON.
- Identidad visual propia desde Figma (enlace pendiente).

## Lighthouse

Medido el 4/12/2026 con Lighthouse 12 sobre la demo publicada.

| Dispositivo | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| Celular | 92 | 100 | 100 | 100 |
| Escritorio | 96 | 100 | 100 | 100 |

La primera medición en celular dio 90, con un movimiento de diseño (CLS) de 0.143. Había dos causas:
- El selector de géneros aparecía recién cuando llegaba la lista y empujaba los resultados hacia abajo.
- El texto "Cargando…" se reemplazaba por la grilla.

Ahora el selector está siempre (deshabilitado hasta que carga), la carga muestra una grilla de esqueletos del mismo tamaño y la primera fila de portadas no usa carga diferida. El CLS bajó a 0.

En celular, el LCP (~3 s) depende sobre todo de la portada que sirve el CDN de AniList.

## Cómo correrlo

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # tests con Vitest
npm run build    # build de producción en dist/
```

No hace falta ninguna clave: la API de AniList es pública.

## Créditos

- Los datos y las imágenes de los títulos vienen de [AniList](https://anilist.co). Las portadas pertenecen a sus respectivos dueños.
- El proyecto es de uso personal y no comercial, dentro de los términos de la API.
