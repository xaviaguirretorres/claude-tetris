# Diseño: mejoras del Tetris

## Intención

Implementar todo lo pendiente de `tetris-sugerencias.md` sin perder el Tetris clásico. El anillo 3×3 ya está hecho.

Las decisiones marcadas con **(propuesta)** salen de Claude; el resto las eligió la persona dueña del proyecto.

## Objetivos

- Tres modos en un menú inicial: **Clásico**, **Arcade** y **Desafío**.
- Hold, piezas nuevas, combos, power-ups, habilidades y cinco retos.

## Fuera de alcance

- Dependencias, bundler, módulos ES, archivos de audio o imágenes.
- Récords guardados, campaña, controles táctiles, multijugador.

## Qué sería un fracaso

- Que Clásico deje de sentirse como un Tetris estándar.
- Que `index.html` deje de funcionar abriéndolo con doble clic.

## Restricciones

- JavaScript vanilla, Canvas y CSS, con scripts clásicos.
- Textos de interfaz en español; etiquetas del HUD en inglés, como ahora.
- Funciona con los temas claro y oscuro.
- Verificación disponible: `node --check` sobre cada script y jugar en el navegador.

## Enfoques

| Enfoque | A favor | En contra |
|---|---|---|
| **Varios scripts por función (elegido)** | Cada función se revisa por separado; sigue abriéndose con doble clic | Globales compartidas; el orden de carga importa |
| Todo en `game.js` | No cambia la estructura | Unas 1500 líneas en un archivo |
| Módulos ES | Dependencias explícitas | Exige servidor local (descartado) |

Scripts, cargados en este orden **(propuesta)**: `pieces.js` (formas, colores, sorteo), `combos.js` (puntuación, efectos, sonido), `powerups.js`, `abilities.js`, `challenges.js`, `modes.js` (menú y qué activa cada modo), `game.js` (núcleo, hold, bucle, teclado y arranque).

## Modos

| | Clásico | Arcade | Desafío |
|---|---|---|---|
| Hold y combos | sí | sí | sí |
| Pentominós, 1×1 y anillo | no | sí | no |
| Power-ups y habilidades | no | sí | no |

El anillo deja de salir en Clásico.

Al cargar aparece el menú. Desafío muestra la lista de los cinco retos, todos disponibles. Las pantallas de fin (GAME OVER, o RETO SUPERADO en Desafío) ofrecen **Reiniciar** (mismo modo o reto) y **Menú**. Al reanudar de la pausa el overlay se oculta (hoy no lo hace).

## Hold (los tres modos)

- `C` o `Shift` guarda la pieza activa; si ya hay una, se intercambian.
- Una vez por pieza; el slot se atenúa mientras está bloqueado.
- La pieza recuperada vuelve arriba, sin rotar **(propuesta)**.
- También se pueden guardar la recompensa 1×1 y los power-ups **(propuesta)**.
- El hold sale de la lista de habilidades: está siempre disponible.

## Piezas (Arcade)

- `+`, `U`, `Y`: 3 % cada una. Anillo: 5 %. El 86 % restante, los siete tetrominós a partes iguales.
- `1×1`: tras un Tetris (4 líneas) pasa a ser la pieza de NEXT.
- Cada pieza nueva tiene color propio.

## Combos (los tres modos)

- **Combo:** la n-ésima pieza consecutiva que limpia líneas multiplica sus puntos por n. Se corta al colocar una pieza que no limpie. Un power-up que no limpie líneas no lo corta **(propuesta)**.
- **T-spin:** la pieza es la T, su último movimiento con efecto fue una rotación, y 3 de las 4 esquinas de su caja 3×3 están ocupadas (pared y suelo cuentan). Puntos base 400 / 800 / 1200 / 1600 para 0 / 1 / 2 / 3 líneas.
- **B2B:** un Tetris o un T-spin con líneas, justo después de otro (contando solo colocaciones que limpian), suma un 50 % a sus puntos base.
- **Perfect Clear:** 2000 puntos al dejar el tablero vacío.
- **Fórmula (propuesta):** base × (1,5 si B2B) × combo × nivel. Perfect Clear suma 2000 × nivel, sin multiplicador de combo. Los puntos por bajar y por caída no cambian.
- Texto animado sobre el tablero (combo, T-spin, B2B, Perfect Clear, nombre del power-up) y pitidos con Web Audio. `M` silencia, y el panel lo indica.

## Power-ups (Arcade)

- Por cada 10 líneas acumuladas, la siguiente pieza de la cola es un bloque 1×1 con icono y efecto al azar. Si coincide con la recompensa 1×1, sale primero el power-up **(propuesta)**.
- El efecto se activa al asentarse y el bloque especial desaparece.
- **Bomba:** borra el 3×3 centrado en el bloque.
- **Rayo:** borra su fila y su columna.
- **Gravedad:** en cada columna los bloques caen hasta tapar los huecos.
- **Congelar:** 5 s sin caída automática; se puede mover y bajar.
- **Tinte:** borra todos los bloques del color que tiene justo debajo; en el suelo, el color más abundante.
- Las líneas que queden completas después del efecto cuentan como las de una pieza: puntúan, suben el combo y suman para el nivel, los power-ups y la barra. Cinco o más (posible con Gravedad) puntúan y cuentan como un Tetris, con B2B y recompensa 1×1 **(propuesta)**. Los bloques borrados por el efecto no dan puntos **(propuesta)**.

## Habilidades (Arcade)

- Barra de 0 a 8: sube 1 por línea limpiada y el exceso se pierde. Llena, se activa una con `1`–`4`, sin pausar, y vuelve a 0. El panel muestra barra y lista.
- `1` **Ver 5:** muestra las cinco siguientes durante 10 piezas.
- `2` **Intercambiar:** la pieza activa se cambia por una nueva del sorteo, arriba. No se puede con un power-up o la 1×1 activos.
- `3` **Ralentizar:** caída a la mitad de velocidad 10 s.
- `4` **Deshacer:** restaura tablero, puntuación, líneas, nivel, combo, cola, hold y cuenta de power-ups a antes de la última colocación; la pieza deshecha vuelve arriba. Solo un paso.
- Si una habilidad no puede aplicarse, la barra no se gasta **(propuesta)**.

## Retos (Desafío)

El panel muestra el objetivo, el progreso y el tiempo. Los números son **(propuesta)**.

1. **Contrarreloj:** 40 líneas en 2 minutos.
2. **Basura:** cada 10 s sube desde abajo una fila gris con un hueco al azar. Se gana aguantando 2 minutos; se pierde si el tablero se desborda. La pieza activa sube si la fila la pisa.
3. **Bloques fijos:** 6 filas inferiores con un dibujo fijo de bloques grises. Se limpian con líneas como cualquier bloque; se gana cuando no queda ninguno.
4. **Invisibles:** los bloques asentados no se ven, ni la pieza fantasma. Se muestran al terminar. 10 líneas.
5. **Rotación inversa:** `↑`/`X` giran en sentido antihorario y la velocidad parte de la del nivel 7. 20 líneas.

## Reglas comunes

- Los temporizadores (retos, congelar, ralentizar) se detienen en pausa y cuentan tiempo de juego. Cada fotograma suma como máximo 1 s, para que volver a una pestaña oculta no agote el tiempo **(propuesta)**.
- El panel muestra solo lo que usa el modo activo, y la lista de controles se actualiza.
- README y CLAUDE.md se actualizan con los modos, controles y scripts.

## Se deja a quien construye

Disposición exacta del panel y del menú, iconos de los power-ups, colores, tonos, duración de las animaciones, el dibujo del reto 3 y las funciones que conectan los scripts.

## Orden de construcción

Separar scripts → menú y modos → hold → piezas → combos → power-ups → habilidades → retos.
