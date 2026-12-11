/* Controles de reproducción, Terminal Didáctica Narradora, Ciclo de Vida y Gantt */
function recomputeAndRender(jumpToEnd = false) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify({ activeAlgo, config })); } catch (e) {}
    terminalClearedAt = -1;
    simResult = runScheduler(activeAlgo, processes, config);
    currentTime = jumpToEnd ? simResult.metrics.totalTime : 0;
    renderSimulationState();
}

function runAllSimulation() {
    stopPlayback();
    if (!simResult) return;
    terminalClearedAt = -1;
    currentTime = simResult.metrics.totalTime;
    renderSimulationState();
}

function resetSimulation() {
    stopPlayback();
    terminalClearedAt = -1;
    currentTime = 0;
    renderSimulationState();
}

function stepSimulation() {
    stopPlayback();
    if (!simResult) return;
    if (currentTime < simResult.metrics.totalTime) {
        currentTime++;
        renderSimulationState();
    }
}

function togglePlayPause() {
    if (!simResult || simResult.metrics.totalTime === 0) return;
    if (isPlaying) {
        stopPlayback();
    } else {
        if (currentTime >= simResult.metrics.totalTime) {
            terminalClearedAt = -1;
            currentTime = 0;
            renderSimulationState();
        }
        isPlaying = true;
        updatePlayButtonUI();
        scheduleNextTick();
    }
}

function scheduleNextTick() {
    if (!isPlaying) return;
    const delay = Math.round(900 / speedMultiplier);
    playTimer = setTimeout(() => {
        if (currentTime < simResult.metrics.totalTime) {
            currentTime++;
            renderSimulationState();
            scheduleNextTick();
        } else {
            stopPlayback();
        }
    }, delay);
}

function stopPlayback() {
    isPlaying = false;
    if (playTimer) clearTimeout(playTimer);
    playTimer = null;
    updatePlayButtonUI();
}

function updatePlayButtonUI() {
    const btn = document.getElementById('btn-play-pause');
    if (btn) {
        btn.innerHTML = isPlaying
            ? `<i data-lucide="pause" class="w-4 h-4"></i><span>Pausar</span>`
            : `<i data-lucide="play" class="w-4 h-4"></i><span>Reproducir</span>`;
    }
    const termBtn = document.getElementById('btn-term-play');
    if (termBtn) {
        termBtn.innerHTML = isPlaying
            ? `<i data-lucide="pause" class="w-3.5 h-3.5"></i><span>Pausar</span>`
            : `<i data-lucide="play" class="w-3.5 h-3.5"></i><span>Reanudar</span>`;
        termBtn.classList.toggle('bg-[#FFD600]', !isPlaying);
        termBtn.classList.toggle('text-[#0A0A0A]', !isPlaying);
        termBtn.classList.toggle('bg-[#2A2A2A]', isPlaying);
        termBtn.classList.toggle('text-[#FFD600]', isPlaying);
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function setSpeed(spd) {
    speedMultiplier = spd;
    document.querySelectorAll('.spd-btn').forEach(b => {
        b.classList.remove('bg-[#FFD600]', 'text-[#0A0A0A]', 'font-bold');
        b.classList.add('text-[#A0A0A0]', 'hover:text-[#F5F5F5]');
    });
    [`spd-${spd}`, `term-spd-${spd}`, `race-spd-${spd}`].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.remove('text-[#A0A0A0]', 'hover:text-[#F5F5F5]');
            el.classList.add('bg-[#FFD600]', 'text-[#0A0A0A]', 'font-bold');
        }
    });
}

function clearTerminal() {
    terminalClearedAt = currentTime + 1;
    renderNarratorTerminal();
    showToast('Consola limpiada');
}

function copyTerminalLog() {
    const body = document.getElementById('terminal-log-body');
    if (!body) return;
    const text = body.innerText.trim();
    if (!text) return showToast('La consola está vacía', 'error');
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
            .then(() => showToast('Log de terminal copiado'))
            .catch(() => showToast('No se pudo copiar al portapapeles', 'error'));
    } else {
        showToast('Portapapeles no disponible', 'error');
    }
}

function renderSimulationState() {
    if (!simResult) return;
    const totalT = simResult.metrics.totalTime;

    const clockEl = document.getElementById('live-clock');
    const totalEl = document.getElementById('live-total-time');
    if (clockEl) clockEl.textContent = currentTime;
    if (totalEl) totalEl.textContent = `/ ${totalT}`;

    const snap = simResult.timeline[Math.min(currentTime, simResult.timeline.length - 1)] || {
        t: 0, runningId: null, notArrived: [], readyQueue: [], completed: [], terminalEvents: [],
        narration: 'Agrega procesos para comenzar la simulación.'
    };

    const narratorEl = document.getElementById('live-narrator');
    if (narratorEl) narratorEl.textContent = snap.narration;

    renderProcessPipeline(snap, totalT);
    renderGantt();
    const gc = document.getElementById('gantt-container');
    if (gc) gc.scrollLeft = gc.scrollWidth;
    renderNarratorTerminal();
    renderMetricsAndTable();
}

function renderProcessPipeline(snap, totalT) {
    const chip = (id, stateClass = '') => {
        const p = processes.find(x => x.id === id);
        const color = p ? p.color : '#A0A0A0';
        return `<span class="proc-chip-anim inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold text-[#0A0A0A] shadow-xs ${stateClass}" style="background-color: ${color}">${escHtml(id)}</span>`;
    };

    const notArrEl = document.getElementById('live-not-arrived');
    if (notArrEl) {
        const list = snap.notArrived || [];
        notArrEl.innerHTML = list.length === 0
            ? `<span class="text-[11px] text-[#6B7280] font-mono">Ninguno</span>`
            : list.map(id => {
                const p = processes.find(x => x.id === id);
                return `<span class="proc-chip-anim inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[#1C1C1C] text-[#A0A0A0] border border-[#2A2A2A]"><span class="w-1.5 h-1.5 rounded-full" style="background:${p ? p.color : '#A0A0A0'}"></span>${escHtml(id)} <span class="text-[9px] text-[#6B7280]">(t=${p ? p.arrival : '?'})</span></span>`;
            }).join('');
    }

    const readyEl = document.getElementById('live-ready');
    if (readyEl) {
        readyEl.innerHTML = snap.readyQueue.length === 0
            ? `<span class="text-[11px] text-[#6B7280] font-mono">Vacía</span>`
            : snap.readyQueue.map(id => chip(id)).join('');
    }

    const cpuEl = document.getElementById('live-cpu');
    if (cpuEl) {
        if (snap.runningId) {
            const done = snap.runningBurst - snap.runningRemaining;
            const pct = Math.round((done / snap.runningBurst) * 100);
            cpuEl.innerHTML = `
                <div class="flex items-center justify-between gap-2 w-full">
                    <span class="proc-chip-anim px-2.5 py-1 rounded-lg text-[#0A0A0A] font-mono text-xs font-bold cpu-pulse" style="background-color: ${snap.runningColor}">${escHtml(snap.runningId)}</span>
                    <span class="text-[11px] font-mono text-[#FFD600] font-semibold">Resta: ${snap.runningRemaining}u</span>
                </div>
                <div class="w-full h-1.5 bg-[#0A0A0A] rounded-full overflow-hidden border border-[#2A2A2A]">
                    <div class="h-full rounded-full transition-all duration-200" style="width: ${pct}%; background-color: ${snap.runningColor}"></div>
                </div>
            `;
        } else {
            const doneAll = currentTime === totalT && totalT > 0;
            cpuEl.innerHTML = `<span class="inline-block px-2.5 py-1 rounded-lg ${doneAll ? 'bg-[#FFD600]/15 text-[#FFD600] border-[#FFD600]/40' : 'bg-[#1C1C1C] text-[#A0A0A0] border-[#2A2A2A]'} border font-mono text-xs font-semibold">${doneAll ? 'FINALIZADO' : 'IDLE'}</span>`;
        }
    }

    const compEl = document.getElementById('live-completed');
    if (compEl) {
        compEl.innerHTML = snap.completed.length === 0
            ? `<span class="text-[11px] text-[#6B7280] font-mono">Ninguno</span>`
            : snap.completed.map(id => `<span class="proc-chip-anim inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">✓ ${escHtml(id)}</span>`).join('');
    }
}

function renderTimelineEventsHTML(timeline, upToTime, clearedAt = -1) {
    if (!timeline || timeline.length === 0) {
        return `<div class="text-[#A0A0A0] font-mono text-xs">$ esperando procesos... Agrega procesos o carga un Ejemplo Didáctico.</div>`;
    }

    const startIdx = clearedAt >= 0 ? clearedAt : 0;
    const endIdx = Math.min(upToTime, timeline.length - 1);

    if (startIdx > endIdx) {
        return `<div class="text-[#A0A0A0] italic text-[11px] font-mono py-1">// Consola limpiada en t=${upToTime}. Avanza la simulación para ver nuevos eventos.</div>`;
    }

    const styleByType = {
        arrive: 'text-sky-300',
        decision: 'text-[#F5F5F5]',
        preempt: 'text-[#FFD600] font-semibold',
        quantum: 'text-amber-300 font-semibold',
        queue: 'text-[#A0A0A0]',
        idle: 'text-[#6B7280] italic',
        finish: 'text-emerald-300 font-bold bg-emerald-500/10 border-l-2 border-emerald-400 pl-2.5 py-0.5 rounded-r',
        math: 'text-emerald-200 font-mono bg-emerald-500/5 border-l-2 border-emerald-400/60 pl-3 py-0.5 rounded-r',
        summary: 'text-[#FFD600] font-bold pt-2',
        formula: 'text-[#FFE64D] font-bold bg-[#FFD600]/10 border-l-2 border-[#FFD600] pl-2.5 py-1 rounded-r'
    };

    let html = '';
    for (let i = startIdx; i <= endIdx; i++) {
        const snap = timeline[i];
        const isLatest = i === endIdx;
        const animClass = isLatest ? 'term-line-new' : '';
        const events = snap.terminalEvents || [];

        html += `<div class="py-2.5 border-b border-[#1C1C1C] last:border-b-0 ${animClass}">`;
        html += `<div class="flex items-start gap-2.5">`;
        html += `<span class="shrink-0 px-2 py-0.5 rounded bg-[#1C1C1C] border border-[#2A2A2A] text-[#FFD600] font-bold text-[11px]">[t=${snap.t}]</span>`;
        html += `<div class="space-y-1.5 flex-1 min-w-0">`;
        events.forEach(ev => {
            if (ev.type === 'formula') {
                let general = '';
                let substitution = ev.text;
                if (ev.kind === 'tat') {
                    general = 'TAT = CT − AT';
                    substitution = `TAT(${escHtml(ev.processId)}) = ${ev.ct} − ${ev.at} = ${ev.result} u`;
                } else if (ev.kind === 'wt') {
                    general = 'WT = TAT − BT';
                    substitution = `WT(${escHtml(ev.processId)}) = ${ev.tat} − ${ev.bt} = ${ev.result} u`;
                } else if (ev.kind === 'avg-tat') {
                    general = 'TAT_promedio = (suma de todos los TAT) / cantidad de procesos';
                    substitution = `(${escHtml(ev.values)}) / ${ev.count} = ${ev.sum} / ${ev.count} = ${Number(ev.result).toFixed(2)} u`;
                } else if (ev.kind === 'avg-wt') {
                    general = 'WT_promedio = (suma de todos los WT) / cantidad de procesos';
                    substitution = `(${escHtml(ev.values)}) / ${ev.count} = ${ev.sum} / ${ev.count} = ${Number(ev.result).toFixed(2)} u`;
                }
                if (general) {
                    html += `<div class="rounded-lg border border-[#FFD600]/40 bg-[#FFD600]/[0.07] px-3 py-2.5 text-[#FFE64D]">
                        <div class="text-[10px] uppercase tracking-wider text-[#A0A0A0] mb-1">Procedimiento matemático</div>
                        <div class="font-sans text-[13px] font-semibold leading-relaxed">${general}</div>
                        <div class="font-mono text-xs text-[#F5F5F5] mt-1">${substitution}</div>
                    </div>`;
                    return;
                }
            }
            const cls = styleByType[ev.type] || 'text-[#F5F5F5]';
            html += `<div class="${cls} leading-relaxed break-words">${escHtml(ev.text)}</div>`;
        });
        html += `</div></div></div>`;
    }
    return html;
}

function renderNarratorTerminal() {
    const body = document.getElementById('terminal-log-body');
    const statusBadge = document.getElementById('terminal-clock-badge');
    if (!body) return;

    if (statusBadge) {
        statusBadge.textContent = `t = ${currentTime} / ${simResult.metrics.totalTime}`;
    }

    body.innerHTML = renderTimelineEventsHTML(simResult ? simResult.timeline : [], currentTime, terminalClearedAt);
    body.scrollTop = body.scrollHeight;
}

function renderGantt() {
    const container = document.getElementById('gantt-container');
    if (!container) return;
    const totalT = simResult.metrics.totalTime;

    if (totalT === 0) {
        container.innerHTML = `<div class="py-10 text-center text-xs text-[#A0A0A0] border border-dashed border-[#2A2A2A] rounded-xl">Agrega procesos en el Paso 1 para ver el Diagrama de Gantt.</div>`;
        return;
    }

    const visibleBlocks = [];
    for (const b of simResult.gantt) {
        if (b.start >= currentTime) break;
        visibleBlocks.push({ ...b, end: Math.min(b.end, currentTime) });
    }

    if (visibleBlocks.length === 0) {
        container.innerHTML = `<div class="py-8 text-center text-xs text-[#A0A0A0] bg-[#0A0A0A] rounded-xl border border-[#2A2A2A]">Presiona <strong class="text-[#FFD600]">Reproducir</strong> o <strong class="text-[#FFD600]">Paso +1</strong> para construir el Diagrama de Gantt.</div>`;
        return;
    }

    const UNIT = 46;
    const W = totalT * UNIT;
    const blocksHTML = visibleBlocks.map((b, idx) => {
        const dur = b.end - b.start;
        const isIdle = b.id === null;
        const isCurrent = idx === visibleBlocks.length - 1 && currentTime < totalT;
        const bgStyle = isIdle ? '' : `background-color: ${b.color};`;
        const extraClass = isIdle
            ? 'idle-pattern text-[#A0A0A0] border-[#2A2A2A]'
            : 'text-[#0A0A0A] border-[#0A0A0A]/25';
        const ringClass = isCurrent ? 'ring-2 ring-[#FFD600] z-10' : '';

        return `
            <div class="gantt-block h-14 flex items-center justify-center font-mono text-sm font-bold border-r last:border-r-0 select-none transition-all duration-150 cursor-pointer ${extraClass} ${ringClass}"
                 style="width: ${dur * UNIT}px; ${bgStyle}" title="${isIdle ? 'IDLE' : escHtml(b.id)}: ${b.start}→${b.end}" data-id="${isIdle ? 'IDLE' : escHtml(b.id)}" onclick="showBlock(this.dataset.id, ${b.start}, ${b.end})">
                <span class="truncate px-1.5">${isIdle ? 'IDLE' : escHtml(b.id)}</span>
                <div class="gantt-tooltip absolute bottom-full left-1/2 mb-2 z-30 bg-[#0A0A0A] text-[#F5F5F5] border border-[#FFD600]/60 text-[11px] font-sans rounded-lg px-3 py-2 shadow-xl whitespace-nowrap">
                    <div class="font-bold font-mono text-[#FFD600]">${isIdle ? 'CPU Libre (IDLE)' : `Proceso ${escHtml(b.id)}`}</div>
                    <div class="text-[#A0A0A0] font-mono text-[10px]">Inicio: ${b.start} • Fin: ${b.end} • Duración: ${dur} u.t.</div>
                </div>
            </div>
        `;
    }).join('');

    const ticks = [];
    for (let i = 0; i <= currentTime; i++) ticks.push(i);
    const ticksHTML = ticks.map(tick => `
        <span class="absolute top-2 -translate-x-1/2 font-mono text-[11px] font-semibold ${tick === currentTime ? 'text-[#FFD600] font-bold' : 'text-[#A0A0A0]'}" style="left: ${tick * UNIT}px">${tick}</span>
    `).join('');

    const playheadLeft = currentTime * UNIT;

    container.innerHTML = `
        <div class="relative" style="width:${W}px">
            <div style="width:${W}px" class="relative h-14 bg-[#0A0A0A] rounded-xl overflow-visible flex border border-[#2A2A2A]">
                ${blocksHTML}
                <div class="gantt-playhead" style="left:${playheadLeft}px" title="Tiempo actual t=${currentTime}">
                    <span class="gantt-playhead-tag">t=${currentTime}</span>
                </div>
            </div>
            <div style="width:${W}px" class="relative h-7 mt-1.5">${ticksHTML}</div>
        </div>
    `;
}

function showBlock(id, a, b) {
    const detailEl = document.getElementById('gantt-detail');
    if (!detailEl) return;
    detailEl.innerHTML = id === 'IDLE'
        ? `<strong class="text-[#FFD600]">CPU libre (IDLE)</strong> de t=${a} a t=${b} (${b - a} u.t.): ningún proceso estaba disponible.`
        : `<strong class="text-[#FFD600]">${escHtml(id)}</strong> ejecutó en CPU de t=${a} a t=${b} (${b - a} u.t.).`;
}

function renderMetricsAndTable() {
    const { avgWT, avgTAT, cpuUtil, throughput } = simResult.metrics;
    const wtEl = document.getElementById('kpi-wt');
    const tatEl = document.getElementById('kpi-tat');
    const cpuEl = document.getElementById('kpi-cpu');
    const thrEl = document.getElementById('kpi-throughput');

    const fin = simResult.stats.length > 0 && currentTime >= simResult.metrics.totalTime;
    if (wtEl) wtEl.textContent = fin ? avgWT.toFixed(2) : '—';
    if (tatEl) tatEl.textContent = fin ? avgTAT.toFixed(2) : '—';
    if (cpuEl) cpuEl.textContent = fin ? `${cpuUtil.toFixed(1)}%` : '—';
    if (thrEl) thrEl.textContent = fin ? throughput.toFixed(2) : '—';

    renderDidacticResultsTable({ ...simResult, stats: simResult.stats.filter(s => s.finish <= currentTime) });
    const foot = document.getElementById('results-table-foot');
    if (!fin && foot) foot.innerHTML = '';
}
