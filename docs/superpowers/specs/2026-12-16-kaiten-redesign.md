# Diseño: Kaiten (rediseño del explorador)

Fecha: 16/12/2026 · Rama: `feat/kaiten-redesign`

## Intención

Que el proyecto tenga identidad propia y no parezca una plantilla. Las funciones no cambian.

*Kaiten* es "giro" en japonés y remite al *kaiten-zushi*, el sushi de cinta: los platos pasan, agarrás lo que querés y el color del plato significa algo. Eso es lo que hace la app: pasan títulos, elegís y les ponés un estado.

## Qué se veía genérico

- Dashboard oscuro por defecto, un acento ámbar y tipografía del sistema (Inter estaba declarada, pero no se cargaba).
- Todos los títulos con la misma tarjeta redondeada y sin jerarquía.
- Encabezado y título de página que decían lo mismo.
- El estado y el puntaje, lo único propio de la app, eran dos selects grises.
- En un celular de 375 px, la primera portada aparecía a los 560 px.

## Enfoques

| Opción | A favor | En contra |
|---|---|---|
| **Cinta y platos (elegida)** | Une el nombre, la navegación y el dato personal. | Sin platos visibles es un carrusel más. |
| Revista en papel de color con faja | El estado va en una faja sobre la portada. | No tiene relación con el nombre. Con la lista vacía no se ve. |
| Estante con lomos | Distinto en Mi lista. | Esconde las portadas; títulos verticales ilegibles en celular. |
| Oscuro con color de cada portada | Poco trabajo. | Igual a cualquier plataforma de streaming; contraste impredecible. |

## Reglas

- **Plato:** en perspectiva, con borde, centro y pie. La portada se apoya adentro y su base sigue la curva. Blanco si el título no está en la lista; de color si está, con el estado escrito. El color nunca va sin su palabra.
- **Cinta:** las tendencias sin filtros (12 títulos) giran siempre, en loop. Se frenan con el mouse, el foco o el botón de pausa. Los relacionados del detalle van en una cinta quieta, con botones. Una búsqueda o un filtro muestran solo la grilla. *(Decidido por Luciano el 16/12: la primera versión no se movía sola.)*
- **Puntaje:** en la esquina superior derecha de la portada, en una insignia con borde amarillo. En el plato va solo el estado.
- **Movimiento:** responde a una acción, dura menos de medio segundo (el giro del plato, 0,9 s) y desaparece con movimiento reducido. La portada solo se levanta donde lleva a algún lado.
- **Pilas:** Mi lista abre con una pila por estado, que también es el filtro. Se dibujan 10 platos como máximo y el número real va escrito. "Todos" y "Me gustaron" siguen como filtros aparte, porque cruzan estados.
- **Tipografía:** Dela Gothic One (afiche japonés) en encabezados y números; Zen Kaku Gothic New en el resto. Los títulos de las tarjetas no usan la display. El japonés nativo usa la fuente del sistema.
- **Sin** dibujos de comida, palabras de comida, texturas de papel ni japonés decorativo. El único japonés es el título original que manda la API.
- **Idioma:** géneros traducidos. La sinopsis llega en inglés: se marca con `lang="en"` y se avisa.

## Fuera de alcance

- Agregar un título desde la cinta, sin entrar al detalle. Es una función nueva y la decide Luciano.
