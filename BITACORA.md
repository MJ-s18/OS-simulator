
# Bitácora Técnica y Protocolo de Colaboración Multi-IA — Proyecto `OS`

> [!IMPORTANT]
> ## Regla Obligatoria de Colaboración Multi-IA
> Este repositorio es mantenido de forma colaborativa por distintas inteligencias artificiales (por ejemplo, **Google Antigravity**, **ChatGPT**, **Claude**, etc.).
> **Toda IA que intervenga en este proyecto DEBE seguir estrictamente estas reglas al finalizar su trabajo:**
> 1. **No borrar ni sobrescribir** las entradas anteriores de esta bitácora. Agrega siempre una **nueva entrada al final** (o en orden cronológico claro debajo del historial).
> 2. Identificarse explícitamente con su **Nombre de IA / Modelo**, **fecha** y **objetivo de la sesión**.
> 3. Documentar el **resumen exacto de los cambios**, la **lista de archivos creados o modificados** y **notas técnicas de relevo (Handoff)** para la siguiente IA (convenciones, invariantes que no deben romperse, y posibles mejoras pendientes).
> 4. Verificar que la nomenclatura académica del curso se mantenga intacta: **`FIFO`**, **`SJF`** (*No Expropiativo* / *Expropiativo SRTF*) y **`RP`** (**Round Robin** con Quantum $Q$).

---

## Historial de Intervenciones

### Entrada #01 — Refactorización Didáctica, Terminal Narradora, Carrera Simultánea y Rediseño Cyber-Terminal

- **Agente / IA:** Google Antigravity (`Gemini 4 Hydrogen`)
- **Fecha:** `2026-12-10`
- **Stack:** HTML5 + Tailwind CSS (CDN) + CSS3 + Vanilla JavaScript (ES6+), sin pasos de compilación (*zero-build*).

#### 1. Resumen del Proyecto y Objetivo Pedagógico
**OS Scheduler Studio** es un simulador web interactivo y didáctico para la enseñanza de planificación de CPU en la asignatura de Sistemas Operativos. Su propósito es que el estudiante no solo obtenga el diagrama de Gantt final, sino que comprenda **por qué** el planificador toma cada decisión segundo a segundo (`t = 0, 1, 2...`), verifique paso a paso el procedimiento matemático (`TF`, `TR`, `TE` y promedios) y compare visualmente el rendimiento entre **FIFO**, **SJF** (con modo **SRTF**) y **RP (Round Robin)**.

#### 2. Changelog Técnico Detallado
1. **Migración académica de nomenclatura (`FCFS` → `FIFO` y `RP` = `Round Robin`):**
   - Se reemplazaron todas las referencias visibles, identificadores DOM, lógica de simulación, gráficos y exportaciones de `FCFS` por **`FIFO`** (*First-In, First-Out* / "Primero en entrar, primero en salir").
   - Se definió **`RP`** exclusivamente como **Round Robin** (planificación por turnos rotativos con **Quantum** $Q$ configurable, valor por defecto `2`). Se eliminó el antiguo modo de "Prioridad" y la columna de prioridad para evitar ambigüedad con `RP`.
   - Se incluyó normalización retrocompatible en `normalizeAlgo()` (`js/algorithms.js`) y `js/main.js` por si `localStorage` conserva claves previas (`FCFS` → `FIFO`, `RR` → `RP`).
2. **Interruptor Global de Expropiación (*Preemptive* vs *No Expropiativo*):**
   - Toggle visible sincronizado entre Vista Individual (`#switch-preemptive`) y Vista Simultánea (`#race-switch-preemptive`) mediante `togglePreemptive()` y `syncPreemptiveControls()`.
   - **FIFO:** Siempre opera como no expropiativo; si el interruptor está activo mientras `FIFO` está seleccionado, se muestra el aviso visual `#fifo-preemptive-notice` (y `#race-fifo-warning` en Carrera 3x).
   - **SJF:** Alterna entre `SJF` clásico (no expropiativo) y `SRTF` (*Shortest Remaining Time First*, expropiativo).
   - **RP (Round Robin):** Siempre expulsa al proceso al agotar su Quantum $Q$ y lo reencola al final de la cola de listos.
3. **Terminal Didáctica con Narrador y Procedimiento Matemático (`renderNarratorTerminal()` en `js/playback.js` + eventos estructurados en `runScheduler()`):**
   - Consola estilo sistema operativo con barra de control propia: **Pausar/Reanudar**, **Velocidad (`0.5x`, `1x`, `2x`)**, **Limpiar consola** (`clearTerminal()`) y **Copiar log** (`copyTerminalLog()`).
   - Registra segundo a segundo: llegadas (`Llega P2 (Ráfaga: 3)`), estado de `Cola de listos`, motivo explícito de selección/expropiación/expiración de Quantum, y al finalizar cada proceso imprime:
     - `TF(P) = minuto de finalización`
     - `TR(P) = TF - Llegada`
     - `TE(P) = TR - Ráfaga`
   - Al concluir todos los procesos imprime las fórmulas explícitas de `Promedio TE` y `Promedio TR`.
4. **Modo Dual de Visualización (Vista Individual + Carrera Simultánea):**
   - Selector directo en la barra de navegación principal (`Estudio`, `Carrera 3x`, `Comparativa`, `Guía`).
   - **Vista Individual (`#view-simulator`):** Ciclo de vida animado de 4 estados (*No llegado → Cola de Listos → Ejecutando en CPU → Terminado*), Diagrama de Gantt con cabezal luminoso de tiempo `t`, Terminal Narradora completa, KPIs y tabla didáctica.
   - **Vista Simultánea (`#view-race` en `js/compare.js`):** Ejecuta **FIFO, SJF y RP** en paralelo sincronizados con el mismo reloj global `raceTime`, con 3 diagramas de Gantt alineados a idéntica escala y un marcador en tiempo real con `Prom. Espera (TE)`, `Prom. Retorno (TR)` y progreso de vaciado de cola.
5. **Escenarios Precargados de 1 Clic (`js/processes.js`):**
   - `basic`: **Escenario 1 — Básico (Llegada en t=0)** (`P1..P4` llegando en `t=0`).
   - `convoy`: **Escenario 2 — Llegadas Desfasadas (Efecto Convoy)** (`P1` largo en `t=0`, cortos en `t=1, 2, 3`).
   - `ties`: **Escenario 3 — Empates y Ráfagas Variadas** (empates de llegada/ráfaga y saltos para probar Quantum en RP y expropiación en SRTF).
6. **Tabla de Resultados Didáctica (`renderDidacticResultsTable()` en `js/ui.js`):**
   - Las celdas de **Retorno (TR)** y **Espera (TE)** muestran el valor destacado arriba y la operación exacta debajo (`TF - Llegada` y `TR - Ráfaga`).
7. **Rediseño Visual Negro + Amarillo Eléctrico y Exportaciones:**
   - Estética *Cyber-Terminal / Industrial Tech* en `css/styles.css` e `index.html`: fondo `#0A0A0A`, superficies `#141414` / `#1C1C1C`, bordes `#2A2A2A`, acento `#FFD600` (hover `#FFE64D`, glow `rgba(255, 214, 0, 0.25)`), texto `#F5F5F5` / `#A0A0A0`.
   - Animaciones de chips de proceso (`procChipIn`), crecimiento de bloques Gantt (`growX`), cabezal luminoso (`gantt-playhead`), y líneas de terminal (`termLineIn`), 100% responsive desde `360px`.
   - Se añadieron exportación a **Imagen PNG** (`exportPNG()`) y **Reporte Markdown** (`doExport('report')`) junto a Excel (`.xlsx`), CSV, JSON y copiado al portapapeles.

#### 3. Arquitectura de Archivos (Mapa para Futuras IAs)
| Archivo | Responsabilidad Principal |
| :--- | :--- |
| `index.html` | Estructura SPA completa con las 4 vistas (`#view-simulator`, `#view-race`, `#view-compare`, `#view-guide`), modal `#export-modal`, y carga ordenada de scripts. |
| `css/styles.css` | Variables de tema `#0A0A0A` + `#FFD600`, patrón `.idle-pattern`, switch `.cyber-switch`, cabezal `.gantt-playhead`, animaciones (`procChipIn`, `termLineIn`, `growX`) y reglas responsive. |
| `js/state.js` | Claves `localStorage` (`v4`), `PALETTE` de alto contraste, estado global de Estudio (`simResult`, `currentTime`, `isPlaying`) y de Carrera (`raceResults`, `raceTime`, `racePlaying`), más `config` (`preemptive`, `rpQuantum`). |
| `js/processes.js` | `escHtml()`, escenarios `getPresetData()` (`basic`, `convoy`, `ties`), CRUD de procesos (`addProcess`, `updateProcessField`, `deleteProcess`), modo `demo`/`custom` y sincronización vía `onDataChanged()`. |
| `js/algorithms.js` | Motor discreto `runScheduler(algo, procList, cfg)` para `FIFO`, `SJF`/`SRTF` y `RP`; genera `gantt`, `timeline` (con `terminalEvents` tipados), `stats` y `metrics`. Controla `selectAlgorithm()`, `togglePreemptive()` y `setQuantum()`. |
| `js/ui.js` | Navegación `switchMainTab()`, `renderDidacticResultsTable()` (con operaciones inline `TF - Llegada` y `TR - Ráfaga`) y `showToast()`. |
| `js/playback.js` | Reproducción del Modo Estudio (`togglePlayPause`, `stepSimulation`, `resetSimulation`, `runAllSimulation`, `setSpeed`), `renderProcessPipeline()`, `renderGantt()`, `renderNarratorTerminal()`, `clearTerminal()` y `copyTerminalLog()`. |
| `js/compare.js` | Motor y render de **Carrera Simultánea** (`recomputeRace`, `renderRaceState`, `computeLiveLaneMetrics`) y de la pestaña **Comparativa** (`getVariants`, `renderComparison` con Chart.js). |
| `js/export.js` | `algoLabel()`, exportación a CSV, JSON, Reporte `.md`, Imagen `.png` (`exportPNG()` via Canvas 2D) y copiado al portapapeles. |
| `js/export-xlsx.js` | Exportación de libro Excel `.xlsx` de 5 hojas (`Resumen`, `Procesos`, `Gantt`, `Comparativa`, `Línea de tiempo`) usando ExcelJS. |
| `js/tour.js` | Tour interactivo de 8 pasos (`TOUR_STEPS`) y atajos de teclado (`Espacio`, `→`, `R`, `1-3`, `?`, `Escape`). |
| `js/main.js` | Inicialización `DOMContentLoaded`: restaura modo, procesos, configuración (con migración segura de claves previas) e iconos Lucide. |

#### 4. Notas de Relevo (Handoff para ChatGPT u otras IAs)
- **Orden de carga de scripts en `index.html`:** `state.js` → `ui.js` → `processes.js` → `algorithms.js` → `playback.js` → `export.js` → `export-xlsx.js` → `compare.js` → `tour.js` → `main.js`. Todos comparten ámbito global para mantener compatibilidad `file://` sin bundler (no convertir a `<script type="module">` salvo que se sirva siempre por HTTP).
- **Invariante de `RP`:** Si en el futuro se pidiera agregar un algoritmo de Prioridad aparte, **no usar las siglas `RP`** para Prioridad; usar `PRIO` o `Prioridad`, porque en este proyecto `RP` significa estrictamente **Round Robin**.
- **Invariante de desempate en `RP`:** Cuando un proceso nuevo llega en el mismo instante `t` en que otro agota su Quantum, `arrivingNow` se encola **antes** que el proceso saliente en `rrQueue`. Cualquier cambio en esa regla debe reflejarse también en `DOCUMENTACION.md`.
- **Dependencias CDN externas:** Tailwind CSS `3.4.17`, Chart.js `4.4.7`, Lucide `0.468.0` y ExcelJS `4.4.0`. El simulador central funciona offline tras caché; `exportXLSX()` valida `typeof ExcelJS === 'undefined'` antes de ejecutarse.

---

### Entrada #02 — Espaciado Amplio de Interfaz + Exportación Nativa a PDF y Word (`.docx`)

- **Agente / IA:** Google Antigravity (`Gemini 4 Hydrogen`)
- **Fecha:** `2026-12-10`
- **Objetivo:** Descomprimir visualmente la interfaz (dar mayor aire y legibilidad entre columnas, tarjetas, Gantt y terminal) e incorporar exportación directa a **PDF (`.pdf`)** y **Word (`.docx`)** además de Excel.

#### 1. Changelog Técnico
1. **Mejora de Espaciado y Proporciones (`index.html`, `css/styles.css`, `js/playback.js`, `js/ui.js`, `js/processes.js`, `js/compare.js`):**
   - Se amplió el contenedor principal de `max-w-7xl` (`1280px`) a `max-w-[1460px]` con márgenes laterales `lg:px-10` y espaciados verticales `space-y-8` / `gap-7 xl:gap-8`.
   - En `#view-simulator`, la columna izquierda usa `lg:col-span-5 xl:col-span-4` para que el formulario de procesos y selector de algoritmos no queden comprimidos en pantallas medianas.
   - El **Ciclo de Vida Animado (4 estados)** pasó de 4 columnas estrechas a una grilla `2x2` (`grid-cols-1 sm:grid-cols-2 gap-3.5`) con padding `p-4`.
   - Bloques del **Diagrama de Gantt** ampliados (`UNIT = 46px`, altura `h-14` en Estudio; `UNIT = 42px`, `h-12` y columna de etiquetas `w-44` en Carrera 3x).
   - **Terminal Narradora** ampliada a `max-h-[380px]`, tipografía `text-[13px]` y mayor separación entre eventos (`py-2.5`).
2. **Nuevo módulo de exportación documental (`js/export-docs.js`) + Modal `#export-modal` (`index.html`):**
   - **`exportPDF()`:** Genera un `.pdf` A4 vectorial mediante `jsPDF 2.5.2` (banner Negro + Amarillo Eléctrico, tarjetas KPI, Gantt vectorial coloreado, tabla didáctica con fórmulas `TR`/`TE`, comparativa y traza completa), con respaldo automático a `@media print` (`window.print()`) si el usuario está sin internet.
   - **`exportWord()`:** Construye un archivo **Word `.docx` (OOXML) real sin dependencias externas** mediante `buildZipStore()` (ZIP método `STORE` + CRC-32) y `buildDocxBytes()` (`[Content_Types].xml`, `_rels/.rels`, `word/document.xml` con tablas estilizadas, Gantt coloreado por celdas y fórmulas).
   - **Orden de carga actualizado en `index.html`:** `export-xlsx.js` → `export-docs.js` → `compare.js` → `tour.js` → `main.js`.

#### 2. Notas de Relevo (Handoff)
- **`export-docs.js` depende de `algoLabel()`, `exportOpts()`, `download()` (`js/export.js`) y `getVariants()` (`js/compare.js`):** mantener estas funciones disponibles en ámbito global.
- Para `.docx` se usa ZIP `STORE` (sin compresión Deflate) para no depender de librerías externas; cualquier editor compatible con OOXML (Microsoft Word, LibreOffice, Google Docs) lo abre directamente.

### Entrada #03 — Narradores de Carrera y Procedimiento Matemático en Exportaciones

- **Agente / IA:** OpenAI Codex (GPT-6)
- **Fecha:** `2026-12-10`
- **Objetivo:** Mostrar narradores separados para FIFO, SJF, SRTF y RP/RR en Carrera 3x y hacer explícitos los datos y cálculos de llegada, ráfaga, retorno y espera, incluyendo las exportaciones.

#### 1. Cambios realizados
1. Se añadió el área `#race-narrators-grid` en la vista Carrera 3x. `renderRaceNarrators()` existente ahora presenta cuatro narradores sincronizados con el reloj global, cada uno con los eventos de su algoritmo y botón de copia.
2. Al llegar cada proceso, la narración ahora define `L(P)` como instante de llegada y `R(P)` como ráfaga total de CPU. Al finalizarlo, conserva el desarrollo `TR = TF - L` y `TE = TR - R` sustituyendo valores concretos.
3. PDF y Word incluyen las definiciones de `L` y `R` y las fórmulas generales; la traza de eventos incluye las sustituciones por proceso.
4. La hoja Procesos de Excel muestra los procedimientos numéricos de TR y TE y los promedios desarrollados; la Línea de tiempo exporta los eventos didácticos completos con estilo monoespaciado.
5. `DOCUMENTACION.md` describe los cuatro narradores y el contenido matemático de los reportes.

#### 2. Archivos modificados
- `index.html`
- `js/algorithms.js`
- `js/export-docs.js`
- `js/export-xlsx.js`
- `DOCUMENTACION.md`
- `BITACORA.md`

#### 3. Notas de relevo
- `renderRaceNarrators()` se alimenta de `raceResults` y `renderTimelineEventsHTML()`; la cuadrícula debe conservar el ID `race-narrators-grid`.
- Se mantiene la nomenclatura académica `FIFO`, `SJF`, `SRTF` y `RP (Round Robin)`.

### Entrada #04 — Presentación Visual de Fórmulas TAT y WT

- **Agente / IA:** OpenAI Codex (GPT-6)
- **Fecha:** `2026-12-10`
- **Objetivo:** Presentar las fórmulas del narrador con notación `TAT`, `CT`, `AT`, `WT` y `BT`, mostrando fórmula general y sustitución numérica.

#### 1. Cambios realizados
1. Los eventos de finalización ahora incluyen campos estructurados para tiempo de finalización, llegada, ráfaga y resultados `TAT`/`WT`, además de su expresión textual para exportación.
2. La terminal individual y los cuatro narradores de Carrera 3x dibujan tarjetas matemáticas: `TAT = CT − AT` con su sustitución, y `WT = TAT − BT` con sus valores.
3. El cierre muestra los procedimientos de `TAT_promedio` y `WT_promedio`, incluyendo suma, cantidad de procesos y resultado calculado.
4. Se alineó la notación de fórmulas en PDF, Word y Excel, preservando `TF`, `TR` y `TE` como equivalencias usadas por las métricas del simulador.
5. `DOCUMENTACION.md` explica la notación y sus equivalencias.

#### 2. Archivos modificados
- `js/algorithms.js`
- `js/playback.js`
- `js/export-docs.js`
- `js/export-xlsx.js`
- `DOCUMENTACION.md`
- `BITACORA.md`

#### 3. Notas de relevo
- Los eventos estructurados conservan `text` para exportadores que generan traza de texto; `renderTimelineEventsHTML()` usa los campos `kind` para crear las tarjetas visuales.
- Equivalencias: `CT = TF`, `TAT = TR`, `WT = TE`, `AT = Llegada`, `BT = Ráfaga`.

### Entrada #05 — Terminología Unificada AT, BT, CT, TAT, WT y Q

- **Agente / IA:** OpenAI Codex (GPT-6)
- **Fecha:** `2026-12-10`
- **Objetivo:** Adoptar en toda la página la terminología conceptual y abreviaciones solicitadas para planificación de CPU.

#### 1. Cambios realizados
1. Se añadió a la Guía una tabla con las definiciones de Proceso, AT, BT, CT, TAT, WT y Q.
2. Se actualizaron campos, encabezados, métricas, comparativas, tablas didácticas y ejemplos para usar las abreviaciones `AT`, `BT`, `CT`, `TAT` y `WT`.
3. Se alinearon las fórmulas y pasos de la Terminal Narradora, guías y exportaciones con `TAT = CT - AT`, `WT = TAT - BT`, `WT_promedio` y `TAT_promedio`.
4. Se conservaron los nombres internos de variables del motor de simulación; los rótulos que ve el usuario usan la terminología de la guía.

#### 2. Archivos modificados
- `index.html`
- `js/algorithms.js`
- `js/ui.js`
- `js/compare.js`
- `js/export.js`
- `js/export-docs.js`
- `js/export-xlsx.js`
- `js/tour.js`
- `DOCUMENTACION.md`
- `BITACORA.md`

### Entrada #06 — Espaciado, Tipografía y Tabla Responsive

- **Agente / IA:** OpenAI Codex (GPT-6)
- **Fecha:** `2026-12-10`
- **Objetivo:** Separar mejor las secciones, reducir elementos visualmente pesados, compactar el editor de procesos y corregir el ajuste de la tabla de resultados en computadora y teléfono.

#### 1. Cambios realizados
1. Se amplió el ritmo vertical de la página y la separación entre columnas del simulador; el panel de procesos usa menos padding, botones de ejemplo compactos y una lista más baja.
2. Se ajustó la tipografía base y el tamaño de las métricas KPI; la Terminal Narradora conserva su tamaño y presentación.
3. La Guía usa menos padding en sus paneles para evitar bloques excesivamente grandes.
4. La tabla de resultados usa layout fijo con anchos de columna definidos, permite envolver el texto de las fórmulas y se desplaza horizontalmente en pantallas pequeñas.
5. Se documentó el ajuste visual en `DOCUMENTACION.md`.

#### 2. Archivos modificados
- `css/styles.css`
- `index.html`
- `DOCUMENTACION.md`
- `BITACORA.md`

#### 3. Notas de relevo
- Mantener el ID `results-table`, el `colgroup` y su contenedor `overflow-x-auto` para que el ajuste de columnas no vuelva a colisionar.
- La consola `#terminal-log-body` queda excluida de los cambios de tamaño tipográfico general.

### Entrada #07 — Guía Introductoria para Principiantes

- **Agente / IA:** OpenAI Codex (GPT-6)
- **Fecha:** `2026-12-10`
- **Objetivo:** Explicar desde cero FIFO, SJF, SRTF, RP/Round Robin, quantum y resolución de ejercicios con lenguaje sencillo.

#### 1. Cambios realizados
1. La Guía de la página presenta CPU y procesos con la analogía de una caja y una fila.
2. Añade explicaciones desplegables paso a paso de FIFO, SJF, SRTF y Round Robin usando los mismos tres procesos, con sus recorridos Gantt.
3. Explica qué mide `Q`, cómo cambia el turno cuando Q es pequeño o grande y la regla para llegadas simultáneas con expiración del quantum.
4. Añade una receta de resolución y una comprobación rápida para `CT`, `TAT` y `WT`.
5. `DOCUMENTACION.md` contiene una explicación equivalente desde cero.

#### 2. Archivos modificados
- `index.html`
- `DOCUMENTACION.md`
- `BITACORA.md`

#### 3. Notas de relevo
- Las explicaciones por algoritmo usan elementos `<details>` para permitir estudiar cada tema por separado y mantener compacta la Guía al abrirla.
- Mantener los ejemplos alineados con `AT`, `BT`, `CT`, `TAT`, `WT` y la convención de cola de RP del simulador.

### Entrada #08 — Correcciones de Revisión del Simulador

- **Agente / IA:** OpenAI Codex (GPT-6)
- **Fecha:** `2026-12-11`
- **Objetivo:** Aplicar y comprobar las ocho correcciones entregadas en `correcciones_os_simulator.md`.

#### 1. Correcciones aplicadas
1. FIFO anuncia empates de `AT` y explica el desempate por orden de lista.
2. La tarjeta de SJF limita la afirmación de espera mínima a la variante expropiativa SRTF.
3. La simulación comienza en `t=0`: KPIs muestran `—`, la tabla enseña solo procesos terminados y los promedios aparecen al final.
4. Los IDs automáticos reutilizan el menor `P<n>` libre; los colores reutilizan el primer color disponible. El placeholder del formulario refleja ese próximo ID.
5. El contador de Carrera 3x usa el texto **Terminados**.
6. Todas las variantes empatadas en la métrica activa aparecen como **Ganador**.
7. El título del gráfico incluye espera, retorno y respuesta promedio; el gráfico ya muestra las tres series.
8. Los bloques Gantt pasan el ID por `data-id` y el detalle escapa el nombre para admitir apóstrofos como `P'1`.
9. Se añadió el comportamiento a `DOCUMENTACION.md`.

#### 2. Archivos modificados
- `js/algorithms.js`
- `index.html`
- `js/playback.js`
- `js/processes.js`
- `js/compare.js`
- `DOCUMENTACION.md`
- `BITACORA.md`

#### 3. Verificación
- `node --check` pasó para todos los módulos JavaScript.
- Una prueba funcional aislada verificó los ocho puntos: empate FIFO, guía SJF/SRTF, métricas y filas progresivas, reutilización de ID/color, rótulo de carrera, empate SJF/SRTF como ganadores, título/series del gráfico y render del ID `P'1`.
- No se agregó Prioridad: la nota de revisión indica dejarla fuera salvo que la materia la solicite.

#### 4. Handoff
- Esta carpeta no contiene `.git` ni un remoto; no hay estado local que comparar contra GitHub ni se publicaron cambios.
- Para vincular la copia se necesita clonar el repositorio correcto o inicializar Git con la URL del remoto esperado.
