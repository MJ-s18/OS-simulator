# Documentación Didáctica — OS Scheduler Studio

Guía práctica diseñada para estudiar **Planificación de CPU** con **FIFO**, **SJF / SRTF** y **RP (Round Robin)** tanto en el simulador web como a mano en tu cuaderno.

La interfaz usa espacios amplios entre secciones, el editor de procesos en formato compacto y tablas que ajustan el texto en escritorio y permiten desplazamiento horizontal en pantallas pequeñas. La Terminal Narradora mantiene su presentación propia.

### Comportamiento de resultados y comparativa
- En el modo paso a paso, la tabla muestra solo los procesos que ya terminaron. Los promedios y métricas globales se revelan al completar la simulación; **Reiniciar** vuelve a dejar la tabla vacía y los valores como `—`.
- Si se elimina un ID automático (por ejemplo, `P1`), el siguiente proceso sin nombre reutiliza el menor número libre y el color que haya quedado disponible.
- En FIFO, el narrador anuncia explícitamente cuando varios procesos comparten el mismo `AT` y aclara que se atiende primero el que aparece antes en la lista.
- En la comparativa, todas las variantes que empatan en la métrica seleccionada reciben la marca **Ganador**. En Carrera 3x, el contador se llama **Terminados**.
- El Gantt pasa el ID del proceso mediante un atributo de datos y escapa el nombre al mostrar su detalle; esto permite nombres con apóstrofos, como `P'1`.

---

## Parte 1: Guía de Uso del Simulador Web

### 1. Cómo abrir el simulador
Este proyecto está hecho en **HTML, CSS y JavaScript puro** (no requiere instalación ni compilación).
- Haz doble clic en `index.html` para abrirlo directo en tu navegador, o ábrelo con **Live Server** en VS Code.

### 2. Agregar procesos o cargar Ejemplos Didácticos (1 clic)
En la columna izquierda (**Paso 1 · Procesos y Ejemplos**) tienes dos formas de trabajar:
- **Modo Ejemplos (1 clic):** Carga al instante cualquiera de los 3 escenarios diseñados para clase:
  1. **1. Básico (`t=0`):** Todos los procesos llegan en el segundo `0`. Ideal para ver sin distracciones la diferencia entre orden de llegada (`FIFO`), trabajo más corto (`SJF`) y turnos (`RP`).
  2. **2. Efecto Convoy:** Un proceso muy largo llega en `t=0` y varios cortos llegan en `t=1, 2, 3`. Muestra cómo `FIFO` hace esperar a todos detrás del gigante y cómo `SJF` / `RP` reaccionan.
  3. **3. Empates y Variadas:** Incluye empates de llegada/ráfaga y llegadas escalonadas para poner a prueba el **Quantum** de `RP` y la expropiación en `SJF (SRTF)`.
- **Modo Mis datos / Edición directa:**
  - Llena el formulario (**ID**, **Llegada (`AT`)**, **Ráfaga (`BT`)**) y pulsa **Agregar Proceso**.
  - También puedes editar cualquier número directamente dentro de la tabla.

### 3. Configurar Algoritmo, Quantum e Interruptor de Expropiación
En el **Paso 2 · Algoritmo y Expropiación**:
1. Elige entre **`FIFO`**, **`SJF / SRTF`** o **`RP (Round Robin)`** (también con las teclas `1`, `2`, `3`).
2. **Interruptor de Expropiación (*Preemptive* vs *No Expropiativo*):**
   - Si está **apagado** (*No Expropiativo*), quien entra a la CPU termina su ráfaga completa antes de soltarla (aplica a `FIFO` y `SJF`).
   - Si está **encendido** (*Expropiativo*), **`SJF`** cambia a **`SRTF`** (*Shortest Remaining Time First*) e interrumpe al proceso actual si llega uno con menor tiempo restante.
   - Si eliges **`FIFO`** con el interruptor encendido, aparecerá un **aviso visual** recordando que `FIFO` por definición nunca expropia.
3. **Quantum (`Q`) en `RP (Round Robin)`:**
   - Ajusta el tamaño del turno con los botones `-` / `+` o escribiendo el número (valor por defecto: **`2`**).

### 4. Terminal Narradora y Ciclo de Vida en Vivo
- En **Paso 3**, usa **Ejecutar Todo**, **Reproducir / Pausar** (`Espacio`), **Paso +1** (`→`) o **Reiniciar** (`R`).
- Observa cómo las fichas de proceso avanzan animadas por los 4 estados:
  `No llegado` → `Cola de Listos` → `Ejecutando en CPU` → `Terminado`.
- Debajo del Diagrama de Gantt (con cabezal luminoso amarillo que marca el tiempo `t`), la **Terminal Narradora** te explica cada segundo:
  - Qué procesos llegan (`[t=1] Llega P2 (Ráfaga: 3)`).
  - Qué hay en la `Cola de listos`.
  - El motivo exacto de cada decisión o expropiación.
  - Al terminar cada proceso, imprime `CT`, `TAT` y `WT` con sus fórmulas y al final calcula los promedios.
- En la barra de la terminal puedes **Pausar/Reanudar**, cambiar la velocidad (`0.5x`, `1x`, `2x`), **Limpiar** la consola o **Copiar log** para pegarlo en tus apuntes.

### 5. Modo Carrera Simultánea (`Carrera 3x`)
En la barra superior, haz clic en **`Carrera 3x`**:
- Ejecuta **`FIFO`**, **`SJF`**, **`SRTF`** y **`RP (Round Robin)`** al mismo tiempo, sincronizados bajo el mismo **Reloj Global `t`**.
- Los cuatro diagramas de Gantt avanzan en paralelo a idéntica escala para ver quién vacía la cola primero.
- El **Marcador en Tiempo Real** compara el **Promedio de Espera (`WT`)**, el **Promedio de Retorno (`TAT`)** y el porcentaje de procesos completados de las cuatro variantes.
- Debajo del Gantt, cada algoritmo tiene su **narrador en vivo**: explica llegadas, decisiones y expropiaciones, y desarrolla `TAT = CT − AT` y `WT = TAT − BT` al finalizar cada proceso. `AT` es el instante de llegada, `BT` la ráfaga total de CPU y `CT` el instante de finalización.
- En las tarjetas de procedimiento, el narrador muestra la fórmula general y debajo la sustitución con los valores del proceso. Al terminar presenta `WT_promedio = (suma de todos los WT) / cantidad de procesos` y el cálculo equivalente para `TAT_promedio`.

### 6. Exportar tus resultados (Excel / PDF / Word / Imagen / Reporte)
Haz clic en **Exportar** encima de la Tabla de Resultados Didáctica para descargar:
- **Excel (`.xlsx`):** Libro profesional con 5 hojas (`Resumen`, `Procesos`, `Gantt` coloreado celda por celda, `Comparativa` y `Línea de tiempo`).
- **PDF (`.pdf`):** Reporte A4 listo para imprimir o entregar, con tarjetas resumen, diagrama de Gantt vectorial a color, tabla con fórmulas (`CT`, `TAT`, `WT`), comparativa y traza completa.
- **Word (`.docx`):** Documento editable para Microsoft Word / Google Docs / LibreOffice con tablas formateadas, Gantt en color, fórmulas y traza paso a paso.
- Los reportes usan `AT`, `BT`, `CT`, `TAT` y `WT`, y desarrollan por proceso `TAT = CT − AT` y `WT = TAT − BT`. La hoja Procesos de Excel incluye el procedimiento sustituido; la Línea de tiempo conserva los eventos matemáticos de la narración.
- **Imagen PNG:** Captura limpia del Diagrama de Gantt y tabla resumen en estilo Negro + Amarillo Eléctrico lista para diapositivas.
- **Reporte (`.md`) / CSV / JSON / Copiar tabla:** Para apuntes, hojas de cálculo o procesamiento de datos.

---

## Parte 2: Guía Teórica y Práctica — Cómo Resolver FIFO, SJF/SRTF y RP a Mano en Cuaderno

### Conceptos Básicos (Analogía Simple)
Imagina una sola ventanilla de atención (**la CPU**) y varias personas (**los procesos**) que llegan con trámites de distinta duración (**ráfaga de CPU**):
- **Tiempo de llegada (`AT`):** Momento en que la persona entra a la fila.
- **Ráfaga de CPU (`BT`):** Tiempo total que necesita en la ventanilla para terminar su trámite.
- **Cola de Listos:** Las personas que ya llegaron y están esperando su turno.

### Si es tu primera vez: la CPU como una caja
La CPU es como una única caja de una tienda: solo atiende a un proceso por vez. Cada proceso llega en su `AT` con una tarea que dura `BT`. Los procesos que ya llegaron y todavía no usan la caja esperan en la cola de listos. El algoritmo de planificación es la regla que decide quién pasa. Si nadie ha llegado, la caja queda libre (`IDLE`).

### Las reglas de cada algoritmo en palabras simples
- **FIFO:** atiende por orden de llegada. El proceso que ya empezó no se interrumpe; termina su `BT` completo antes de que pase el siguiente.
- **SJF:** cuando la CPU queda libre, elige entre los procesos que ya llegaron el que tiene el `BT` más pequeño. Una vez que empieza, lo deja terminar.
- **SRTF:** revisa cuánto trabajo le falta a cada proceso. Si llega uno al que le falta menos que al que está usando la CPU, pausa el actual y cambia al más corto. Si hay empate, esta simulación mantiene el proceso actual.
- **RP / Round Robin:** reparte la CPU en turnos. Cada proceso puede trabajar hasta `Q` unidades por turno. Si termina antes, sale; si todavía le falta, vuelve al final de la fila.

### Quantum (`Q`) explicado con un temporizador
Imagina que cada persona recibe un temporizador cuando pasa a la caja. `Q` es el máximo de tiempo de ese turno; no es el tiempo total que necesita para completar su tarea. Con un `Q` pequeño, todos tienen oportunidad de usar la CPU pronto, pero hay muchos cambios de turno. Con uno grande, cada proceso puede trabajar más tiempo seguido y Round Robin puede parecerse a FIFO. No existe un único `Q` perfecto para todos los ejercicios; prueba el valor indicado por el problema o el simulador.

Si un proceso nuevo llega exactamente cuando otro agota su quantum, la convención del simulador pone primero al recién llegado en la cola y luego devuelve al final al proceso que agotó el turno.

### Receta para resolverlo sin perderse
1. Escribe el `AT` y el `BT` de todos los procesos.
2. Empieza en `t = 0`. Si aún no llegó nadie, dibuja `IDLE` hasta el próximo `AT`.
3. Aplica la regla del algoritmo seleccionado y dibuja quién usa la CPU.
4. Escribe los tiempos al inicio y al final de cada bloque del Gantt. En SRTF revisa cada nueva llegada; en Round Robin, también cuando se acaba `Q`.
5. El último tiempo del bloque de un proceso es su `CT`. Calcula `TAT = CT - AT` y luego `WT = TAT - BT`.
6. Para el promedio, suma los tiempos de todos los procesos y divide entre la cantidad de procesos.

Una comprobación rápida es `TAT = BT + WT`: el tiempo desde la llegada hasta la finalización se compone del tiempo usando la CPU más el tiempo esperando.

### Las 3 Fórmulas Clave (¡Apréndelas de memoria!)
Para cada proceso `P`, una vez dibujado el Diagrama de Gantt:

1. **Tiempo de finalización (`CT`):**
   $$\text{CT}(P) = \text{instante exacto donde termina el último bloque de } P \text{ en el Gantt}$$
2. **Tiempo de retorno (`TAT`):** *(Cuánto tiempo pasó desde que llegó hasta que salió totalmente)*
   $$\text{TAT}(P) = \text{CT}(P) - \text{AT}(P)$$
3. **Tiempo de espera (`WT`):** *(Cuánto tiempo estuvo esperando sin ser atendido)*
   $$\text{WT}(P) = \text{TAT}(P) - \text{BT}(P)$$

Y al final, los **Promedios**:
$$\text{WT}_{promedio} = \frac{\sum \text{WT}}{N}, \qquad \text{TAT}_{promedio} = \frac{\sum \text{TAT}}{N}$$

### Reglas Paso a Paso para Dibujar el Diagrama de Gantt
1. Empieza en `t = 0`. Mira qué procesos tienen `Llegada <= t`.
2. Si no hay ninguno listo, dibuja un bloque `IDLE` hasta que llegue el siguiente proceso.
3. Si hay procesos en la cola, aplica la regla del algoritmo activo para elegir quién entra a la CPU.
4. Avanza el reloj, anota en el borde inferior cada cambio de proceso (`0, 2, 4...`), y verifica si durante la ejecución llegó algún proceso nuevo.
5. Repite hasta que la suma de bloques ejecutados de cada proceso sea igual a su **Ráfaga**.

---

### Ejemplos Resueltos Completos (Mismos Datos para las cuatro variantes)

Usaremos este conjunto de 3 procesos para ver cómo cambia todo según el algoritmo:

| Proceso | Llegada (`AT`) | Ráfaga (`BT`) |
| :---: | :---: | :---: |
| **P1** | `0` | `5` |
| **P2** | `1` | `3` |
| **P3** | `2` | `2` |

---

#### Ejemplo 1: `FIFO` (First-In, First-Out — No Expropiativo)
**Analogía:** Fila normal del supermercado. El primero que llega se atiende hasta que termina.

- **Paso a paso:**
  - En `t=0`: Solo llegó `P1` (`R=5`). Se ejecuta completo de `0` a `5`.
  - En `t=5`: Ya están en cola `P2` (llegó en `1`) y `P3` (llegó en `2`). Como `P2` llegó antes, entra de `5` a `8`.
  - En `t=8`: Entra `P3` de `8` a `10`.

**Diagrama de Gantt (`FIFO`):**
```text
|      P1      |    P2    |  P3  |
0              5          8     10
```

**Tabla y Cálculos:**

| Proceso | Llegada (`AT`) | Ráfaga (`BT`) | `CT` | `TAT = CT - AT` | `WT = TAT - BT` |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **P1** | 0 | 5 | **5** | `5 - 0 =` **5** | `5 - 5 =` **0** |
| **P2** | 1 | 3 | **8** | `8 - 1 =` **7** | `7 - 3 =` **4** |
| **P3** | 2 | 2 | **10** | `10 - 2 =` **8** | `8 - 2 =` **6** |

- **Promedio TAT** = `(5 + 7 + 8) / 3` = `20 / 3` = **`6.67 u`**
- **Promedio WT** = `(0 + 4 + 6) / 3` = `10 / 3` = **`3.33 u`**

---

#### Ejemplo 2A: `SJF` No Expropiativo (Shortest Job First)
**Analogía:** En la sala de emergencias atienden primero al caso más rápido de resolver, pero una vez que el doctor empieza con un paciente, no lo deja a medias.

- **Paso a paso:**
  - En `t=0`: Solo está `P1` (`R=5`). Entra a CPU y **no se interrumpe**, así que corre de `0` a `5`.
  - En `t=5`: Están esperando `P2` (`R=3`) y `P3` (`R=2`). Como `2 < 3`, gana **`P3`** y corre de `5` a `7`.
  - En `t=7`: Solo queda **`P2`**, corre de `7` a `10`.

**Diagrama de Gantt (`SJF No Expropiativo`):**
```text
|      P1      |  P3  |    P2    |
0              5      7         10
```

**Tabla y Cálculos:**

| Proceso | Llegada (`AT`) | Ráfaga (`BT`) | `CT` | `TAT = CT - AT` | `WT = TAT - BT` |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **P1** | 0 | 5 | **5** | `5 - 0 =` **5** | `5 - 5 =` **0** |
| **P2** | 1 | 3 | **10** | `10 - 1 =` **9** | `9 - 3 =` **6** |
| **P3** | 2 | 2 | **7** | `7 - 2 =` **5** | `5 - 2 =` **3** |

- **Promedio TAT** = `(5 + 9 + 5) / 3` = `19 / 3` = **`6.33 u`**
- **Promedio WT** = `(0 + 6 + 3) / 3` = `9 / 3` = **`3.00 u`**

---

#### Ejemplo 2B: `SJF` Expropiativo (`SRTF` — Shortest Remaining Time First)
**Analogía:** Si estás atendiendo un trámite largo y llega alguien con un trámite muchísimo más corto que lo que te falta, pausas al actual y atiendes al corto.

- **Paso a paso:**
  - `t=0`: Solo está `P1` (`resta 5`). Empieza `P1`.
  - `t=1`: A `P1` le restan **`4u`**. Llega `P2` con **`3u`**. Como `3 < 4`, **`P2` expropia a `P1`**. `P1` vuelve a la cola con `4u` pendientes.
  - `t=2`: A `P2` le restan **`2u`**. Llega `P3` con **`2u`**. Hay empate (`2 = 2`); por regla, **se mantiene el proceso actual (`P2`)** para no cambiar sin necesidad. `P2` termina en `t=4`.
  - `t=4`: Disponibles `P3 (2u)` y `P1 (4u)`. Gana **`P3`** (`2 < 4`) y corre de `4` a `6`.
  - `t=6`: Solo queda `P1` (`4u`), termina de `6` a `10`.

**Diagrama de Gantt (`SRTF`):**
```text
| P1 |    P2    |  P3  |     P1     |
0    1          4      6           10
```

**Tabla y Cálculos:**

| Proceso | Llegada (`AT`) | Ráfaga (`BT`) | `CT` *(último bloque)* | `TAT = CT - AT` | `WT = TAT - BT` |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **P1** | 0 | 5 | **10** | `10 - 0 =` **10** | `10 - 5 =` **5** |
| **P2** | 1 | 3 | **4** | `4 - 1 =` **3** | `3 - 3 =` **0** |
| **P3** | 2 | 2 | **6** | `6 - 2 =` **4** | `4 - 2 =` **2** |

- **Promedio TAT** = `(10 + 3 + 4) / 3` = `17 / 3` = **`5.67 u`**
- **Promedio WT** = `(5 + 0 + 2) / 3` = `7 / 3` = **`2.33 u`** *(¡el menor posible!)*

---

#### Ejemplo 3: `RP` (Round Robin) con `Quantum Q = 2`
**Analogía:** Turnos cronometrados en un juego: cada jugador tiene como máximo `Q = 2` unidades de tiempo. Si no termina, vuelve al final de la fila.

- **Regla importante de cola en cuaderno:** Si en un mismo segundo `t` llega un proceso nuevo y otro agota su Quantum, **primero entra a la cola el que acaba de llegar**, y después se reencola el que agotó su Quantum.
- **Paso a paso:**
  - `t=0`: Entra `P1` (`0..2`, le quedan `3u`). En `t=1` llegó `P2` → Cola: `[P2]`.
  - `t=2`: Llega `P3` → Cola: `[P2, P3]`. `P1` agota su `Q=2` y vuelve al final → Cola: `[P2, P3, P1]`. Sale del frente **`P2`** (`2..4`, le queda `1u`).
  - `t=4`: `P2` agota su `Q=2` y vuelve al final → Cola: `[P3, P1, P2]`. Sale **`P3`** (`4..6`, le quedan `0u` → **termina en `t=6`**).
  - `t=6`: Sale del frente **`P1`** (`6..8`, le queda `1u`).
  - `t=8`: `P1` agota su `Q=2` → Cola: `[P2, P1]`. Sale **`P2`** (`8..9`, termina con `1u` antes de agotar el Quantum → **termina en `t=9`**).
  - `t=9`: Sale **`P1`** (`9..10` → **termina en `t=10`**).

**Diagrama de Gantt (`RP`, `Q = 2`):**
```text
| P1 | P2 | P3 | P1 | P2 | P1 |
0    2    4    6    8    9   10
```

**Tabla y Cálculos:**

| Proceso | Llegada (`AT`) | Ráfaga (`BT`) | `CT` *(último bloque)* | `TAT = CT - AT` | `WT = TAT - BT` |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **P1** | 0 | 5 | **10** | `10 - 0 =` **10** | `10 - 5 =` **5** |
| **P2** | 1 | 3 | **9** | `9 - 1 =` **8** | `8 - 3 =` **5** |
| **P3** | 2 | 2 | **6** | `6 - 2 =` **4** | `4 - 2 =` **2** |

- **Promedio TAT** = `(10 + 8 + 4) / 3` = `22 / 3` = **`7.33 u`**
- **Promedio WT** = `(5 + 5 + 2) / 3` = `12 / 3` = **`4.00 u`**

---

### Consejo Final de Estudio
Introduce estos mismos 3 procesos (`P1: 0, 5`, `P2: 1, 3`, `P3: 2, 2`) en el simulador en modo **Mis datos**, abre la **Terminal Narradora** y compárala línea por línea con tu cuaderno. Luego abre **`Carrera 3x`** para ver los 4 narradores (FIFO, SJF, SRTF y RP/RR) siguiendo la misma carrera y desarrollando cada cálculo.
