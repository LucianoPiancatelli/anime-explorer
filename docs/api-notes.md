# Notas sobre la API de AniList

Prueba hecha el 4/12/2026 desde el navegador (servidor de desarrollo), con consultas reales.

- **Límite actual: 30 consultas por minuto.** Es lo que devuelve `X-RateLimit-Limit`. La documentación dice 90, pero AniList está en modo degradado. En una ráfaga de prueba, el 429 llegó en la consulta 25.
- **El 429 se puede leer desde el navegador.** Llega con `status` 429 y cuerpo JSON. No se ve como un error de red.
- **`Retry-After` no se puede leer.** La configuración de CORS de AniList no lo expone. Sí expone `X-RateLimit-Limit`, `X-RateLimit-Remaining` y `X-RateLimit-Reset` (en el 429). Por eso el cliente calcula los segundos de espera con `X-RateLimit-Reset` cuando falta `Retry-After`.
- **Un id inexistente** devuelve HTTP 404 con `errors[0].status = 404`, y el cliente lo trata como `not-found`.
- **`GenreCollection`** incluye "Ecchi" y "Hentai", así que hay que filtrarlos en el cliente.
- **Autores:**
  - En el anime (id 21, One Piece): el estudio principal (Toei Animation) más el staff con rol "Original Creator".
  - En el manga (id 30013): el staff con rol "Story & Art".
