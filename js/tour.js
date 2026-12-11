/* Tour guiado interactivo + atajos de teclado */
const TOUR_STEPS = [
    { tab: 'simulator', sel: '#process-list-body', up: 'section', title: '1 · Tus procesos y Ejemplos', text: 'Define llegada y ráfaga en la tabla o carga uno de los 3 Ejemplos Didácticos en 1 clic.' },
    { tab: 'simulator', sel: '#algo-btn-FIFO', up: 'section', title: '2 · Algoritmo y Expropiación', text: 'Elige FIFO, SJF o RP (Round Robin), configura el Quantum Q y activa o desactiva el interruptor Expropiativo.' },
    { tab: 'simulator', sel: '#btn-play-pause', up: '.flex-wrap', title: '3 · Controles en vivo', text: 'Reproducir avanza segundo a segundo; Paso +1 avanza una unidad. Atajos: Espacio, → y R.' },
    { tab: 'simulator', sel: '#terminal-log-body', up: 'section', title: '4 · Terminal Narradora', text: 'Consola paso a paso: explica por qué se elige cada proceso y desglosa CT, TAT y WT con sus fórmulas.' },
    { tab: 'simulator', sel: '#gantt-container', up: 'section', title: '5 · Diagrama de Gantt', text: 'Cada bloque crece suavemente con el cabezal luminoso de tiempo t. Haz clic o pasa el cursor para inspeccionar.' },
    { tab: 'simulator', sel: '#main-tab-race', title: '6 · Carrera Simultánea', text: 'Ejecuta FIFO, SJF y RP al mismo tiempo con el mismo reloj global para ver cuál vacía la cola más rápido.' },
    { tab: 'simulator', sel: '#main-tab-compare', title: '7 · Comparativa', text: 'Gráficos de barras y tabla comparativa de todas las variantes con el ganador automático.' },
    { tab: 'simulator', sel: '#main-tab-guide', title: '8 · Guía y Defensa', text: 'Fórmulas clave, reglas de cálculo manual y preguntas típicas de examen.' }
];

let tourIdx = -1;

function startTour() {
    toggleOnboarding(false);
    tourIdx = 0;
    showTourStep();
}

function endTour() {
    tourIdx = -1;
    document.getElementById('tour-layer')?.remove();
}

function showTourStep() {
    const st = TOUR_STEPS[tourIdx];
    if (!st) return endTour();
    if (activeMainTab !== st.tab) switchMainTab(st.tab);

    let el = document.querySelector(st.sel);
    if (el && st.up) el = el.closest(st.up) || el;
    if (!el) return endTour();

    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(() => {
        document.getElementById('tour-layer')?.remove();
        const r = el.getBoundingClientRect();
        const last = tourIdx === TOUR_STEPS.length - 1;
        const layer = document.createElement('div');
        layer.id = 'tour-layer';
        const below = r.bottom + 200 < innerHeight;
        layer.innerHTML = `
            <div class="tour-spot" style="top:${r.top - 6}px;left:${r.left - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></div>
            <div class="tour-pop" style="top:${below ? Math.min(r.bottom + 14, innerHeight - 200) : Math.max(r.top - 190, 12)}px;left:${Math.min(Math.max(r.left, 12), innerWidth - Math.min(330, innerWidth - 24) - 12)}px">
                <div class="text-[10px] font-mono font-bold text-[#FFD600]">${tourIdx + 1} / ${TOUR_STEPS.length}</div>
                <div class="text-sm font-bold text-[#F5F5F5] mt-0.5">${st.title}</div>
                <p class="text-xs text-[#A0A0A0] mt-1 leading-relaxed">${st.text}</p>
                <div class="flex items-center justify-between mt-3">
                    <button onclick="endTour()" class="text-[11px] text-[#A0A0A0] hover:text-[#F5F5F5]">Saltar</button>
                    <div class="flex gap-2">
                        ${tourIdx > 0 ? '<button onclick="tourIdx--;showTourStep()" class="px-3 py-1.5 text-xs rounded-lg bg-[#1C1C1C] border border-[#2A2A2A] text-[#F5F5F5]">Atrás</button>' : ''}
                        <button onclick="${last ? 'endTour()' : 'tourIdx++;showTourStep()'}" class="px-3 py-1.5 text-xs font-bold rounded-lg bg-[#FFD600] hover:bg-[#FFE64D] text-[#0A0A0A]">${last ? '¡Listo!' : 'Siguiente'}</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(layer);
    }, 320);
}

document.addEventListener('keydown', e => {
    if (e.target.closest('input, select, textarea') || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
        endTour();
        closeExport();
        return;
    }
    const k = e.key.toLowerCase();
    if (k === '?') return startTour();

    if (activeMainTab === 'simulator') {
        if (k === ' ') { e.preventDefault(); togglePlayPause(); }
        else if (k === 'arrowright') stepSimulation();
        else if (k === 'r') resetSimulation();
        else if ('123'.includes(k) && k) selectAlgorithm(['FIFO', 'SJF', 'RP'][+k - 1]);
    } else if (activeMainTab === 'race') {
        if (k === ' ') { e.preventDefault(); toggleRacePlayPause(); }
        else if (k === 'arrowright') stepRace();
        else if (k === 'r') resetRace();
    }
});
