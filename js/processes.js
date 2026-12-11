/* Escenarios didácticos, persistencia y CRUD de procesos */
function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function getPresetData(type) {
    if (type === 'convoy') {
        // Escenario 2: Llegadas Desfasadas (Efecto Convoy)
        return [
            { id: 'P1', arrival: 0, burst: 12, color: PALETTE[0] },
            { id: 'P2', arrival: 1, burst: 2, color: PALETTE[1] },
            { id: 'P3', arrival: 2, burst: 1, color: PALETTE[2] },
            { id: 'P4', arrival: 3, burst: 2, color: PALETTE[3] }
        ];
    }
    if (type === 'ties') {
        // Escenario 3: Empates y Ráfagas Variadas (prueba Quantum RP y Expropiación SJF/SRTF)
        return [
            { id: 'P1', arrival: 0, burst: 7, color: PALETTE[0] },
            { id: 'P2', arrival: 1, burst: 4, color: PALETTE[1] },
            { id: 'P3', arrival: 1, burst: 4, color: PALETTE[2] },
            { id: 'P4', arrival: 2, burst: 2, color: PALETTE[3] },
            { id: 'P5', arrival: 4, burst: 1, color: PALETTE[4] }
        ];
    }
    // Escenario 1: Básico (Todos llegan en t=0)
    return [
        { id: 'P1', arrival: 0, burst: 6, color: PALETTE[0] },
        { id: 'P2', arrival: 0, burst: 2, color: PALETTE[1] },
        { id: 'P3', arrival: 0, burst: 8, color: PALETTE[2] },
        { id: 'P4', arrival: 0, burst: 3, color: PALETTE[3] }
    ];
}

function loadProcesses() {
    try {
        const raw = localStorage.getItem(procKey());
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && (appMode === 'custom' || parsed.length)) {
                processes = parsed.map((p, i) => ({
                    id: String(p.id || `P${i + 1}`),
                    arrival: Math.max(0, parseInt(p.arrival, 10) || 0),
                    burst: Math.max(1, parseInt(p.burst, 10) || 1),
                    color: p.color || PALETTE[i % PALETTE.length]
                }));
                return;
            }
        }
    } catch (e) {}
    processes = appMode === 'demo' ? getPresetData('basic') : [];
    saveProcesses();
}

function saveProcesses() {
    try { localStorage.setItem(procKey(), JSON.stringify(processes)); } catch (e) {}
}

function loadPreset(type) {
    processes = getPresetData(type);
    saveProcesses();
    onDataChanged();
    const names = {
        basic: 'Escenario 1 — Básico (t=0)',
        convoy: 'Escenario 2 — Efecto Convoy',
        ties: 'Escenario 3 — Empates y Variadas'
    };
    showToast(`${names[type] || 'Escenario'} cargado`);
}

function generateRandomProcesses() {
    const count = Math.floor(Math.random() * 3) + 4;
    processes = [];
    for (let i = 0; i < count; i++) {
        processes.push({
            id: `P${i + 1}`,
            arrival: i === 0 ? 0 : Math.floor(Math.random() * 7),
            burst: Math.floor(Math.random() * 7) + 2,
            color: PALETTE[i % PALETTE.length]
        });
    }
    saveProcesses();
    onDataChanged();
    showToast(`${count} procesos aleatorios generados`);
}

function renderProcessList() {
    const tbody = document.getElementById('process-list-body');
    const nameInput = document.getElementById('input-name');
    if (nameInput) {
        let nextId = 1;
        while (processes.some(p => p.id.toLowerCase() === `p${nextId}`)) nextId++;
        nameInput.placeholder = `P${nextId}`;
    }
    if (!tbody) return;

    if (processes.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-[#A0A0A0]">${appMode === 'demo' ? 'Sin procesos. Carga un ejemplo didáctico o agrega uno arriba.' : 'Tu espacio está vacío. Agrega tu primer proceso arriba.'}</td></tr>`;
        return;
    }

    tbody.innerHTML = processes.map((p, idx) => `
        <tr class="hover:bg-[#1C1C1C] transition-colors">
            <td class="py-3 px-4">
                <div class="flex items-center gap-2.5">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/10" style="background-color: ${p.color}"></span>
                    <input type="text" value="${escHtml(p.id)}" onchange="updateProcessField(${idx}, 'id', this.value)" class="w-16 font-mono font-bold text-[#F5F5F5] bg-transparent border border-transparent hover:border-[#2A2A2A] focus:border-[#FFD600] rounded px-1.5 py-1 focus:outline-none">
                </div>
            </td>
            <td class="py-3 px-2.5 text-center">
                <input type="number" min="0" max="100" value="${p.arrival}" onchange="updateProcessField(${idx}, 'arrival', this.value)" class="w-16 text-center font-mono bg-[#0A0A0A] border border-[#2A2A2A] text-[#F5F5F5] rounded-lg py-1.5 focus:outline-none focus:border-[#FFD600]">
            </td>
            <td class="py-3 px-2.5 text-center">
                <input type="number" min="1" max="50" value="${p.burst}" onchange="updateProcessField(${idx}, 'burst', this.value)" class="w-16 text-center font-mono bg-[#0A0A0A] border border-[#2A2A2A] text-[#F5F5F5] rounded-lg py-1.5 focus:outline-none focus:border-[#FFD600]">
            </td>
            <td class="py-3 px-3 text-right">
                <button onclick="deleteProcess(${idx})" title="Eliminar" class="p-1.5 text-[#A0A0A0] hover:text-rose-400 rounded-lg transition-colors">
                    <i data-lucide="x" class="w-4 h-4"></i>
                </button>
            </td>
        </tr>
    `).join('');
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function addProcess(e) {
    e.preventDefault();
    const nameInput = document.getElementById('input-name');
    let n = 1;
    while (processes.some(p => p.id.toLowerCase() === `p${n}`)) n++;
    const id = nameInput.value.trim() || `P${n}`;
    const arrival = Math.min(100, Math.max(0, parseInt(document.getElementById('input-arrival').value, 10) || 0));
    const burst = Math.min(50, Math.max(1, parseInt(document.getElementById('input-burst').value, 10) || 1));
    if (processes.length >= MAX_PROCS) return showToast(`Máximo ${MAX_PROCS} procesos`, 'error');
    if (processes.some(p => p.id.toLowerCase() === id.toLowerCase())) return showToast(`Ya existe un proceso "${id}". Usa otro ID.`, 'error');
    const color = PALETTE.find(c => !processes.some(p => p.color === c)) || PALETTE[processes.length % PALETTE.length];
    processes.push({ id, arrival, burst, color });
    nameInput.value = '';
    saveProcesses();
    onDataChanged();
    showToast(`Proceso ${id} agregado`);
}

function updateProcessField(idx, field, value) {
    if (!processes[idx]) return;
    if (field === 'id') {
        const nid = value.trim() || `P${idx + 1}`;
        if (processes.some((p, i) => i !== idx && p.id.toLowerCase() === nid.toLowerCase())) {
            showToast(`El ID "${nid}" ya existe`, 'error');
            renderProcessList();
            return;
        }
        processes[idx].id = nid;
    } else if (field === 'arrival') {
        processes[idx].arrival = Math.min(100, Math.max(0, parseInt(value, 10) || 0));
    } else if (field === 'burst') {
        processes[idx].burst = Math.min(50, Math.max(1, parseInt(value, 10) || 1));
    }
    saveProcesses();
    onDataChanged();
}

function deleteProcess(idx) {
    const removed = processes.splice(idx, 1)[0];
    saveProcesses();
    onDataChanged();
    showToast(`Proceso ${removed.id} eliminado`);
}

function clearAllProcesses() {
    processes = [];
    saveProcesses();
    onDataChanged();
    showToast('Lista de procesos vaciada');
}

function onDataChanged() {
    stopPlayback();
    stopRacePlayback();
    renderProcessList();
    renderRaceProcessChips();
    recomputeAndRender(false);
    if (activeMainTab === 'race') recomputeRace(true);
    if (activeMainTab === 'compare') renderComparison();
}

// ===== Modo Demostración / Mis Datos =====
function updateModeUI() {
    ['demo', 'custom'].forEach(m => {
        const b = document.getElementById('mode-' + m);
        if (!b) return;
        const on = m === appMode;
        b.classList.toggle('bg-[#FFD600]', on);
        b.classList.toggle('text-[#0A0A0A]', on);
        b.classList.toggle('font-bold', on);
        b.classList.toggle('text-[#A0A0A0]', !on);
        b.setAttribute('aria-pressed', on);
    });
    const presetsEl = document.getElementById('demo-presets');
    if (presetsEl) presetsEl.classList.toggle('hidden', appMode !== 'demo');
    const hint = document.getElementById('mode-hint');
    if (hint) {
        hint.innerHTML = appMode === 'demo'
            ? '<strong class="text-[#FFD600]">Ejemplos Didácticos:</strong> escenarios listos para estudiar y comparar en 1 clic.'
            : '<strong class="text-[#FFD600]">Mis datos:</strong> espacio limpio para tus propios ejercicios. Se guarda por separado.';
    }
}

function setMode(mode) {
    if (mode === appMode) return;
    stopPlayback();
    stopRacePlayback();
    appMode = mode;
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) {}
    loadProcesses();
    updateModeUI();
    renderProcessList();
    renderRaceProcessChips();
    recomputeAndRender(false);
    if (activeMainTab === 'race') recomputeRace(true);
    if (activeMainTab === 'compare') renderComparison();
    showToast(mode === 'demo' ? 'Modo Ejemplos Didácticos' : 'Modo Mis datos');
}
