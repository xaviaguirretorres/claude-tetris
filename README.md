# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Al abrir el juego se elige uno de tres modos:

| Modo | Qué incluye |
| ---- | ----------- |
| **Clásico** | Las 7 piezas estándar, hold y combos |
| **Arcade** | Además, piezas especiales, power-ups y habilidades |
| **Desafío** | Cinco retos con objetivo, con hold y combos |

### Común a todos los modos

- Tablero de **10 × 20**, rotación con _wall kicks_, soft drop, hard drop y pieza fantasma.
- **Hold**: guarda la pieza activa, una vez por turno.
- **Combos**: limpiar con piezas consecutivas multiplica los puntos (x2, x3…). Bonus por **T-spin**, **B2B** (+50 %) y **Perfect Clear** (2000 × nivel), con textos animados y sonido.
- Puntuación base 100 / 300 / 500 / 800 por nivel; el nivel sube cada 10 líneas.
- Tema claro/oscuro, pausa y Game Over con reinicio o vuelta al menú.

### Arcade

- **Piezas**: `+`, `U`, `Y` (3 % cada una) y anillo 3×3 (5 %). Tras un Tetris llega una pieza 1×1.
- **Power-ups** (uno cada 10 líneas): Bomba (3×3), Rayo (fila y columna), Gravedad (compacta huecos), Congelar (5 s sin caída) y Tinte (borra el color sobre el que aterriza).
- **Habilidades**: 8 líneas llenan la barra. Ver 5 piezas, Intercambiar, Ralentizar 10 s o Deshacer la última colocación.

### Desafío

| Reto | Objetivo |
| ---- | -------- |
| Contrarreloj | 40 líneas en 2 minutos |
| Basura | Aguantar 2 minutos; cada 10 s sube una fila |
| Bloques fijos | Limpiar todos los bloques grises |
| Invisibles | 10 líneas sin ver los bloques asentados |
| Rotación inversa | 20 líneas girando en sentido antihorario, desde la velocidad del nivel 7 |

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza                    |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `C` o `Shift` | Hold (guardar / recuperar)    |
| `1` – `4` | Habilidades (solo Arcade)         |
| `M`       | Silenciar / activar sonido        |
| `P`       | Pausar / reanudar                 |

---

## Cómo funciona

Scripts clásicos que comparten el ámbito global, cargados desde `index.html` en este orden:

| Archivo | Responsabilidad |
| ------- | --------------- |
| `pieces.js` | Constantes del tablero, colores, formas, sorteo y rotaciones |
| `combos.js` | Puntuación, combo, B2B, T-spin, textos animados y sonido |
| `powerups.js` | Bloques especiales y sus efectos |
| `abilities.js` | Barra de energía, habilidades y deshacer |
| `challenges.js` | Los cinco retos y su panel |
| `modes.js` | Configuración de modos y menú |
| `game.js` | Estado, colisiones, hold, cola, bucle, dibujo, teclado y arranque |

- El tablero es una matriz `ROWS × COLS` donde cada celda guarda `0` o un índice de color (1–13).
- `lockPiece()` fija la pieza (o activa su power-up), borra filas, puntúa, reparte premios y saca la siguiente.
- `loop()` usa `requestAnimationFrame` y llama a `tick(dt)`, que avanza temporizadores y gravedad.

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html
├── style.css
├── pieces.js
├── combos.js
├── powerups.js
├── abilities.js
├── challenges.js
├── modes.js
├── game.js
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear:

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `COLORS`       | Paleta de colores por tipo de pieza      | 13 colores            |
| `SPECIAL_CHANCES` | Probabilidad de las piezas especiales | 3 % / 3 % / 3 % / 5 % |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `dropInterval` | Velocidad inicial de caída en ms         | `1000`                |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
