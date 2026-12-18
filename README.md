# Kaiten

Buscador de anime y manga con catálogo personal. *Kaiten* es "giro" en japonés, como en *kaiten-zushi*, el sushi de cinta: los títulos pasan, agarrás lo que querés y el color del plato dice en qué estado lo tenés.

Buscás un título, mirás su detalle (sinopsis, autor, géneros y relacionados) y lo guardás en tu lista con estado y puntaje.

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
  - Sin búsqueda ni filtros, las tendencias pasan por una cinta y siguen en una grilla.
  - "Cargar más" suma páginas.
- **Detalle:**
  - Portada, sinopsis, formato, año, episodios o capítulos, géneros, autor y relacionados.
  - El tráiler se reproduce ahí mismo, cuando AniList tiene uno.
  - Desde ahí guardás el título en tu lista: la portada queda apoyada en el plato de su estado.
- **Mi lista:**
  - Una pila de platos por estado (Planeado, Viendo/Leyendo, Completado, Dropeado), que también es el filtro. Aparte, "Me gustaron" (puntaje 8 o más).
  - Filtro por anime o manga y edición en la misma lista.
- **La URL guarda la búsqueda, los filtros, la página y el estado elegido en Mi lista.** Podés compartir un enlace, recargar o volver con Atrás y quedás en el mismo lugar, con el mismo scroll.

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

**En Mi lista, las filas no se mueven mientras editás.** Qué filas se ven y en qué orden queda fijo hasta que cambiás de filtro. Si no, cada flecha sobre el estado movía o escondía la fila y el foco se perdía. Para quitar un título hay que usar el botón: el estado ya no tiene la opción "Sin agregar", así que pasar por ahí con las flechas no borra nada.

**"Me gustaron" se calcula a partir del puntaje.** No es un dato guardado aparte, así nunca puede contradecir al puntaje.

**Clave versionada en `localStorage`** (`anime-explorer:library:v1`). Si cambia la forma de los datos, una v2 puede migrar desde la v1. Leer lo guardado nunca rompe la app: un JSON roto o datos ajenos dan una lista vacía o parcial.

**Mi lista no llama a la API.** Cada entrada guarda lo mínimo para mostrarse: título, portada, tipo y formato.

**Filtro de contenido para adultos.** Es una demo pública, así que todas las consultas usan `isAdult: false` y excluyen el género Ecchi. Un título filtrado se ve como "no disponible", igual que uno que no existe.

**La sinopsis como texto.** AniList la manda con etiquetas HTML. Las quito y la muestro como texto, sin `dangerouslySetInnerHTML`, para no inyectar HTML ajeno en la página.

**El tráiler es una miniatura hasta que la tocás.** El reproductor de YouTube es pesado y la mayoría entra al detalle sin verlo. Por eso el `<iframe>` se crea recién con el clic, y el foco pasa al video. Uso `youtube-nocookie.com`, el modo de privacidad mejorada de YouTube.

**El id del tráiler se valida.** Viene de una API ajena y termina en la dirección de un `<iframe>`, así que solo acepto letras, números, guiones y guiones bajos. Si no hay tráiler, o no es de YouTube, la sección no aparece.

**Accesibilidad:**
- Se navega todo con teclado, con foco visible.
- Todos los campos tienen etiqueta.
- Una región `aria-live` anuncia cuántos resultados hay, los errores y lo que guardás.
- Si una edición saca un título del filtro actual, el foco pasa al título de la página en vez de perderse.
- Se respeta `prefers-reduced-motion`.
- Los colores están verificados: el texto tiene 5.5:1 o más.

## Diseño

La primera versión era un dashboard oscuro genérico. El rediseño sale del nombre ([especificación](docs/superpowers/specs/2026-12-16-kaiten-redesign.md)).

**Un color por estado, siempre con su palabra.** Es lo que hace un restaurante de cinta con los platos. El color solo no alcanza para alguien que no los distingue, así que el estado va escrito. El texto sobre cada plato tiene un contraste de 6.7:1 o más.

**El plato es un SVG en perspectiva y la portada se apoya adentro.** La primera versión era medio óvalo plano con un rectángulo encima y no parecían parte de lo mismo. Ahora la base de la portada sigue la curva del plato. El mismo dibujo se usa en las tarjetas, los botones de estado y las pilas.

**Las animaciones responden a algo que hiciste.** Al pasar por un título, la portada se levanta y el plato gira, que es lo que significa *kaiten*. Al elegir un estado, la portada cae en el plato nuevo. Solo se mueven solos la cinta de tendencias y los platos vacíos mientras carga la página. Todo es CSS, sin librerías.

**El giro mueve las marcas del borde, no el plato.** Una elipse se ve igual en cualquier ángulo. Las marcas son un trazo punteado y la animación corre su `stroke-dashoffset`.

**Los filtros son `<select>` reales con `appearance: base-select`.** Un desplegable hecho con `<div>` obliga a programar el teclado y el lector de pantalla. Así los resuelve el navegador y el CSS solo cambia el diseño. Si el navegador no lo soporta, se abre su lista de siempre.

**Movimiento reducido.** Si la persona lo pidió en su sistema, no hay animaciones ni demoras. Los desplegables y la transición entre páginas necesitan reglas propias, porque el selector `*` no los alcanza.

**La cinta de tendencias gira siempre y no tiene fin.** Los 12 títulos se dibujan tres veces seguidas y ves la copia del medio. Antes de llegar a una punta, la posición salta una copia entera: la imagen es idéntica, así que el salto no se nota. La cuenta es una función pura con sus tests (`src/lib/loop.js`).

**El loop mueve el scroll real, no un `transform`.** Así la misma cinta se puede mover con el dedo, el trackpad o el teclado. Avanza un píxel por cuadro a 60 Hz, porque el scroll va en píxeles enteros y otras velocidades se ven a los tirones.

**Se puede frenar.** Se detiene con el mouse encima o con el foco adentro, y hay un botón de pausa, porque en un celular no existe el hover (WCAG 2.2.2). Con movimiento reducido arranca quieta. Las copias están ocultas para el lector de pantalla y el teclado: se recorren 12 títulos, no 36.

**Las cintas recuerdan su posición.** `<ScrollRestoration />` solo restaura el scroll de la ventana. Guardo el de cada cinta en un `Map`, así Atrás te deja en la portada que habías tocado. La de relacionados no gira: suele tener pocos títulos y se mueve con botones.

**Buscar o filtrar apaga la cinta.** Una cinta sirve para pasear. Si buscaste algo, querés comparar, y para eso es mejor la grilla.

**Las pilas dibujan 10 platos como máximo.** El número real va escrito. Con 200 títulos completados, una pila a escala no entraría en la pantalla.

**Botones y no radios para el estado.** Con radios, cada flecha del teclado ya guardaría un estado.

**`cqw` y no `vw` para la cinta de borde a borde.** En Windows, `100vw` incluye la barra de scroll y la página se desplaza de costado.

**Tipografías propias y livianas.** Dela Gothic One y Zen Kaku Gothic New, solo el juego latino (33 KB en total), servidas desde el proyecto. Los títulos en japonés usan la fuente del sistema, porque una fuente japonesa completa pesa varios MB.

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
- Guardar un título desde la cinta, sin entrar al detalle.

## Lighthouse

Medido el 4/12/2026 con Lighthouse 12 sobre la demo publicada, antes del rediseño.

| Dispositivo | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| Celular | 92 | 100 | 100 | 100 |
| Escritorio | 96 | 100 | 100 | 100 |

El rediseño todavía no está publicado. Medido en local el 16/12/2026, con las dos versiones en las mismas condiciones:

| Explorar en celular | Rendimiento | Accesibilidad | Buenas prácticas | SEO | CLS |
|---|---|---|---|---|---|
| Antes | 89 | 100 | 100 | 100 | 0 |
| Kaiten | 85 | 100 | 100 | 100 | 0 a 0.017 |

En escritorio da 100 en las cuatro. En celular, el detalle da 89 y Mi lista 98. Explorar queda por debajo de la meta de 90: la primera portada espera al código y a la respuesta de AniList, y ese día pesaba 128 KB. Demorar las demás portadas no lo mejoró. Hay que volver a medirlo cuando esté publicado.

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
- Tipografías: [Dela Gothic One](https://fonts.google.com/specimen/Dela+Gothic+One) y [Zen Kaku Gothic New](https://fonts.google.com/specimen/Zen+Kaku+Gothic+New), con licencia SIL Open Font License 1.1.
- El proyecto es de uso personal y no comercial, dentro de los términos de la API.
