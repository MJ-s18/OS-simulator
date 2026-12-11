/* Modo Carrera Simultánea (FIFO, SJF, RP en vivo) y Pestaña Comparativa */

/* ================================================== */
/* MODO CARRERA SIMULTÁNEA (VISTA SIMULTÁNEA)        */
/* ================================================== */
function renderRaceProcessChips() {
    const el = document.getElementById('race-process-chips');
    if (!el) return;
    if (!processes || processes.length === 0) {
        el.innerHTML = `<span class="text-xs text-[#A0A0A0]">Sin procesos cargados. Elige un ejemplo didáctico arriba o agrégalos en Vista Individual.</span>`;
        return;
    }
    el.innerHTML = processes.map(p => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0A0A0A] border border-[#2A2A2A] text-[11px] font-mono text-[#F5F5F5]">
            <span class="w-2 h-2 rounded-full" style="background-color:${p.color}"></span>
            <strong class="text-[#FFD600]">${escHtml(p.id)}</strong>
            <span class="text-[#A0A0A0]">L:${p.arrival} R:${p.burst}</span>
        </span>
    `).join('');
}

function recomputeRace(jumpToEnd = true) {
    syncPreemptiveControls();
    renderRaceProcessChips();
    raceResults = {
        FIFO: runScheduler('FIFO', processes, { ...config, preemptive: false }),
        SJF: runScheduler('SJF', processes, { ...config, preemptive: false }),
        SRTF: runScheduler('SJF', processes, { ...config, preemptive: true }),
        RP: runScheduler('RP', processes, config)
    };
    raceMaxTime = Math.max(
        raceResults.FIFO.metrics.totalTime,
        raceResults.SJF.metrics.totalTime,
        raceResults.SRTF.metrics.totalTime,
        raceResults.RP.metrics.totalTime
    );
    raceTime = jumpToEnd ? raceMaxTime : 0;
    renderRaceState();
}

function runAllRace() {
    stopRacePlayback();
    if (!raceResults) recomputeRace(true);
    raceTime = raceMaxTime;
    renderRaceState();
}

function resetRace() {
    stopRacePlayback();
    raceTime = 0;
    renderRaceState();
}

function stepRace() {
    stopRacePlayback();
    if (!raceResults) return;
    if (raceTime < raceMaxTime) {
        raceTime++;
        renderRaceState();
    }
}

function toggleRacePlayPause() {
    if (!raceResults || raceMaxTime === 0) return;
    if (racePlaying) {
        stopRacePlayback();
    } else {
        if (raceTime >= raceMaxTime) raceTime = 0;
        racePlaying = true;
        updateRacePlayBtn();
        scheduleNextRaceTick();
    }
}

function scheduleNextRaceTick() {
    if (!racePlaying) return;
    const delay = Math.round(900 / speedMultiplier);
    raceTimer = setTimeout(() => {
        if (raceTime < raceMaxTime) {
            raceTime++;
            renderRaceState();
            scheduleNextRaceTick();
        } else {
            stopRacePlayback();
        }
    }, delay);
}

function stopRacePlayback() {
    racePlaying = false;
    if (raceTimer) clearTimeout(raceTimer);
    raceTimer = null;
    updateRacePlayBtn();
}

function updateRacePlayBtn() {
    const btn = document.getElementById('btn-race-play');
    if (!btn) return;
    btn.innerHTML = racePlaying
        ? `<i data-lucide="pause" class="w-4 h-4"></i><span>Pausar Carrera</span>`
        : `<i data-lucide="play" class="w-4 h-4"></i><span>Iniciar Carrera</span>`;
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function computeLiveLaneMetrics(res, t) {
    const laneTotal = res.metrics.totalTime;
    const tEff = Math.min(t, laneTotal);
    const snap = res.timeline[Math.min(tEff, res.timeline.length - 1)] || {
        runningId: null, readyQueue: [], completed: [], avgWaitSoFar: 0
    };
    const finishedStats = res.stats.filter(s => s.finish <= tEff);
    const avgWaitLive = tEff >= laneTotal ? res.metrics.avgWT : (snap.avgWaitSoFar || 0);
    const avgTatLive = tEff >= laneTotal
        ? res.metrics.avgTAT
        : (finishedStats.length > 0 ? finishedStats.reduce((a, s) => a + s.turnaround, 0) / finishedStats.length : 0);

    return {
        tEff,
        laneTotal,
        done: laneTotal > 0 && t >= laneTotal,
        snap,
        avgWaitLive,
        avgTatLive,
        finishedCount: finishedStats.length
    };
}

function renderRaceState() {
    if (!raceResults) return;
    const clockEl = document.getElementById('race-clock');
    const totalEl = document.getElementById('race-total-time');
    if (clockEl) clockEl.textContent = raceTime;
    if (totalEl) totalEl.textContent = `/ ${raceMaxTime}`;

    const lanes = [
        { key: 'FIFO', title: 'FIFO', sub: 'First-In, First-Out (No Expropiativo)', res: raceResults.FIFO },
        { key: 'SJF', title: 'SJF', sub: 'No Expropiativo (Más Corto Primero)', res: raceResults.SJF },
        { key: 'SRTF', title: 'SRTF', sub: 'SJF Expropiativo (Menor Restante)', res: raceResults.SRTF },
        { key: 'RP', title: `RP / RR (Q=${config.rpQuantum})`, sub: 'Round Robin · Turnos rotativos', res: raceResults.RP }
    ];

    const laneData = lanes.map(l => ({ ...l, live: computeLiveLaneMetrics(l.res, raceTime) }));
    const allFinished = raceMaxTime > 0 && raceTime >= raceMaxTime;
    const minWait = allFinished ? Math.min(...laneData.map(l => l.res.metrics.avgWT)) : null;

    // Marcador comparativo en tiempo real (4 tarjetas lado a lado)
    const boardEl = document.getElementById('race-scoreboard');
    if (boardEl) {
        if (processes.length === 0) {
            boardEl.innerHTML = `<div class="col-span-full p-6 text-center text-xs text-[#A0A0A0] bg-[#141414] border border-[#2A2A2A] rounded-2xl">Agrega procesos o carga un Ejemplo Didáctico para iniciar la carrera simultánea.</div>`;
        } else {
            boardEl.innerHTML = laneData.map(l => {
                const isWinner = allFinished && Math.abs(l.res.metrics.avgWT - minWait) < 1e-9;
                const progressPct = processes.length > 0 ? Math.round((l.live.finishedCount / processes.length) * 100) : 0;
                return `
                    <div class="p-5 rounded-2xl border transition-all ${isWinner ? 'bg-[#1C1C1C] border-[#FFD600] shadow-[0_0_24px_rgba(255,214,0,0.18)]' : 'bg-[#141414] border-[#2A2A2A]'}">
                        <div class="flex items-start justify-between gap-3">
                            <div>
                                <div class="flex items-center gap-2">
                                    <span class="text-sm font-bold text-[#F5F5F5]">${l.title}</span>
                                    ${isWinner ? '<span class="px-2 py-0.5 rounded-full bg-[#FFD600] text-[#0A0A0A] text-[10px] font-bold">MEJOR WT</span>' : ''}
                                </div>
                                <span class="text-[11px] text-[#A0A0A0] block mt-0.5">${l.sub}</span>
                            </div>
                            <span class="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold shrink-0 ${l.live.done ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35' : 'bg-[#0A0A0A] text-[#FFD600] border border-[#2A2A2A]'}">
                                ${l.live.done ? `FIN t=${l.live.laneTotal}` : (l.live.snap.runningId ? `CPU: ${escHtml(l.live.snap.runningId)}` : 'IDLE')}
                            </span>
                        </div>

                        <div class="grid grid-cols-2 gap-2.5 mt-3.5">
                            <div class="p-2.5 rounded-xl bg-[#0A0A0A] border border-[#2A2A2A]">
                                <span class="text-[10px] uppercase tracking-wider text-[#A0A0A0] block">Prom. Espera (WT)</span>
                                <span class="text-lg font-mono font-bold ${isWinner ? 'text-[#FFD600]' : 'text-[#F5F5F5]'}">${l.live.avgWaitLive.toFixed(2)} <span class="text-[11px] font-normal text-[#A0A0A0]">u</span></span>
                            </div>
                            <div class="p-2.5 rounded-xl bg-[#0A0A0A] border border-[#2A2A2A]">
                                <span class="text-[10px] uppercase tracking-wider text-[#A0A0A0] block">Prom. Retorno (TAT)</span>
                                <span class="text-lg font-mono font-bold text-[#F5F5F5]">${l.live.avgTatLive.toFixed(2)} <span class="text-[11px] font-normal text-[#A0A0A0]">u</span></span>
                            </div>
                        </div>

                        <div class="mt-3.5 space-y-1.5">
                            <div class="flex items-center justify-between text-[10px] font-mono text-[#A0A0A0]">
                                <span>Terminados: ${l.live.finishedCount}/${processes.length} procesos</span>
                                <span>${progressPct}%</span>
                            </div>
                            <div class="w-full h-1.5 bg-[#0A0A0A] rounded-full overflow-hidden border border-[#2A2A2A]">
                                <div class="h-full rounded-full transition-all duration-200 ${l.live.done ? 'bg-emerald-400' : 'bg-[#FFD600]'}" style="width:${progressPct}%"></div>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    // 4 Diagramas de Gantt paralelos sincronizados al mismo reloj y escala
    const ganttEl = document.getElementById('race-gantts-container');
    if (ganttEl) {
        if (raceMaxTime === 0) {
            ganttEl.innerHTML = `<div class="py-10 text-center text-xs text-[#A0A0A0] border border-dashed border-[#2A2A2A] rounded-xl">No hay procesos para graficar.</div>`;
        } else {
            const UNIT = 42;
            const W = Math.max(raceMaxTime * UNIT, 300);
            const playheadLeft = raceTime * UNIT;

            const scaleTicks = [];
            for (let i = 0; i <= raceMaxTime; i++) scaleTicks.push(i);
            const rulerHTML = `
                <div class="flex items-center gap-4 min-w-max mb-2">
                    <div class="w-44 shrink-0 text-[11px] font-mono uppercase tracking-wider text-[#A0A0A0]">Reloj Global (t)</div>
                    <div class="relative h-6" style="width:${W}px">
                        ${scaleTicks.map(tick => `<span class="absolute top-0 -translate-x-1/2 font-mono text-[11px] ${tick === raceTime ? 'text-[#FFD600] font-bold' : 'text-[#6B7280]'}" style="left:${tick * UNIT}px">${tick}</span>`).join('')}
                    </div>
                </div>
            `;

            const lanesHTML = laneData.map(l => {
                const visibleBlocks = [];
                for (const b of l.res.gantt) {
                    if (b.start >= l.live.tEff) break;
                    visibleBlocks.push({ ...b, end: Math.min(b.end, l.live.tEff) });
                }

                const blocksHTML = visibleBlocks.map((b, idx) => {
                    const dur = b.end - b.start;
                    const isIdle = b.id === null;
                    const isCurrent = idx === visibleBlocks.length - 1 && !l.live.done && l.live.tEff > 0;
                    return `
                        <div class="gantt-block h-12 flex items-center justify-center font-mono text-xs font-bold border-r last:border-r-0 select-none ${isIdle ? 'idle-pattern text-[#A0A0A0] border-[#2A2A2A]' : 'text-[#0A0A0A] border-[#0A0A0A]/25'} ${isCurrent ? 'ring-2 ring-[#FFD600] z-10' : ''}"
                             style="width:${dur * UNIT}px;${isIdle ? '' : `background-color:${b.color}`}"
                             title="${l.title} · ${isIdle ? 'IDLE' : b.id}: t=${b.start}→${b.end}">
                            <span class="truncate px-1">${isIdle ? 'IDLE' : escHtml(b.id)}</span>
                        </div>
                    `;
                }).join('');

                const readyText = l.live.snap.readyQueue.length ? l.live.snap.readyQueue.join(', ') : 'Vacía';

                return `
                    <div class="flex items-center gap-4 min-w-max py-3 border-b border-[#1C1C1C] last:border-b-0">
                        <div class="w-44 shrink-0">
                            <div class="text-xs font-bold text-[#F5F5F5] flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full ${l.live.done ? 'bg-emerald-400' : 'bg-[#FFD600]'}"></span>
                                <span>${l.title}</span>
                            </div>
                            <div class="text-[11px] font-mono text-[#A0A0A0] truncate mt-1">Cola: [${escHtml(readyText)}]</div>
                        </div>
                        <div class="relative h-12 bg-[#0A0A0A] rounded-xl border border-[#2A2A2A] flex overflow-visible" style="width:${W}px">
                            ${blocksHTML}
                            <div class="gantt-playhead" style="left:${playheadLeft}px"></div>
                        </div>
                    </div>
                `;
            }).join('');

            ganttEl.innerHTML = `<div class="space-y-1">${rulerHTML}${lanesHTML}</div>`;
            ganttEl.scrollLeft = ganttEl.scrollWidth;
        }
    }

    renderRaceNarrators(laneData);
}

function renderRaceNarrators(laneData) {
    const grid = document.getElementById('race-narrators-grid');
    if (!grid) return;

    grid.innerHTML = laneData.map(l => {
        const logHTML = typeof renderTimelineEventsHTML === 'function'
            ? renderTimelineEventsHTML(l.res.timeline, l.live.tEff, -1)
            : '';
        return `
            <div class="bg-[#141414] rounded-2xl border border-[#2A2A2A] overflow-hidden flex flex-col">
                <div class="px-4 py-3 bg-[#1C1C1C] border-b border-[#2A2A2A] flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0 ${l.live.done ? 'bg-emerald-400' : 'bg-[#FFD600]'}"></span>
                        <div class="min-w-0">
                            <span class="text-xs font-mono font-bold text-[#F5F5F5] block truncate">Narrador ${l.title}</span>
                            <span class="text-[10px] text-[#A0A0A0] block truncate">${l.sub}</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <span class="px-2 py-0.5 rounded bg-[#0A0A0A] border border-[#2A2A2A] text-[10px] font-mono font-bold text-[#FFD600]">t = ${l.live.tEff} / ${l.live.laneTotal}</span>
                        <button onclick="copyRaceNarrator('${l.key}')" title="Copiar narración" class="p-1.5 rounded-lg bg-[#0A0A0A] hover:bg-[#2A2A2A] border border-[#2A2A2A] text-[#A0A0A0] hover:text-[#FFD600]">
                            <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                </div>
                <div id="race-narrator-body-${l.key}" class="bg-[#0A0A0A] p-4 max-h-72 overflow-y-auto font-mono text-xs space-y-0.5 flex-1">
                    ${logHTML}
                </div>
            </div>
        `;
    }).join('');

    laneData.forEach(l => {
        const box = document.getElementById(`race-narrator-body-${l.key}`);
        if (box) box.scrollTop = box.scrollHeight;
    });
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function copyRaceNarrator(key) {
    const box = document.getElementById(`race-narrator-body-${key}`);
    if (!box) return;
    const text = box.innerText.trim();
    if (!text) return showToast('Narrador vacío', 'error');
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
            .then(() => showToast(`Narración ${key} copiada`))
            .catch(() => showToast('No se pudo copiar', 'error'));
    }
}

/* ================================================== */
/* PESTAÑA COMPARATIVA (GRÁFICOS Y TABLA GLOBAL)      */
/* ================================================== */
function getVariants() {
    return [
        { key: 'FIFO', label: 'FIFO (No expropiativo)', cfg: { preemptive: false } },
        { key: 'SJF', label: 'SJF (No expropiativo)', cfg: { preemptive: false } },
        { key: 'SJF', label: 'SJF · SRTF (Expropiativo)', cfg: { preemptive: true } },
        { key: 'RP', label: `RP · Round Robin (Q=${config.rpQuantum})`, cfg: { rpQuantum: config.rpQuantum } }
    ];
}

function renderComparison() {
    const full = getVariants().map(a => ({ ...a, res: runScheduler(a.key, processes, { ...config, ...a.cfg }) }));
    const results = full.map(a => ({ ...a, ...a.res.metrics }));
    const rankEl = document.getElementById('rank-by');
    const rank = rankEl ? rankEl.value : 'avgWT';
    const rankName = { avgWT: 'WT (tiempo de espera)', avgTAT: 'TAT (tiempo de retorno)', avgRT: 'tiempo de respuesta' }[rank];
    let winner = results[0];

    const winnerNameEl = document.getElementById('winner-name');
    const winnerSumEl = document.getElementById('winner-summary');

    if (processes.length > 0) {
        const sorted = [...results].sort((a, b) => (a[rank] - b[rank]) || (a.avgWT - b.avgWT));
        winner = sorted[0];
        const worst = sorted[sorted.length - 1];
        const ties = sorted.filter(r => Math.abs(r[rank] - winner[rank]) < 1e-9).length > 1;
        if (winnerNameEl) winnerNameEl.textContent = winner.label;
        if (winnerSumEl) {
            winnerSumEl.innerHTML = `Con tus procesos actuales, <strong class="text-[#FFD600]">${winner.label}</strong> logra el menor ${rankName} promedio (<strong class="text-[#FFD600]">${winner[rank].toFixed(2)} u.t.</strong>), ${(worst[rank] - winner[rank]).toFixed(2)} u.t. menos que ${worst.label}.${ties ? ' <em>Hay empate con otra variante.</em>' : ''} Recuerda: el mejor algoritmo depende de la métrica priorizada.`;
        }
    } else {
        if (winnerNameEl) winnerNameEl.textContent = 'Sin procesos';
        if (winnerSumEl) winnerSumEl.textContent = 'Agrega procesos en el Simulador para comparar los algoritmos.';
    }

    const maxT = Math.max(1, ...results.map(r => r.totalTime));
    const cmpGantts = document.getElementById('compare-gantts');
    if (cmpGantts) {
        cmpGantts.innerHTML = full.map(f => `
            <div class="flex items-center gap-3 min-w-[440px]">
                <span class="w-48 shrink-0 text-[11px] font-semibold text-[#F5F5F5]">${f.label}</span>
                <div class="flex h-7 rounded-lg overflow-hidden border border-[#2A2A2A] bg-[#0A0A0A]" style="width:${(f.res.metrics.totalTime / maxT) * 100}%">
                    ${f.res.gantt.map(b => `<div class="flex items-center justify-center text-[10px] font-mono font-bold ${b.id ? 'text-[#0A0A0A]' : 'idle-pattern text-[#A0A0A0]'}" style="width:${((b.end - b.start) / f.res.metrics.totalTime) * 100}%;${b.id ? 'background:' + b.color : ''}" title="${b.id || 'IDLE'}: ${b.start}→${b.end}">${b.id || ''}</div>`).join('')}
                </div>
            </div>`).join('');
    }

    const tbody = document.getElementById('compare-table-body');
    if (tbody) {
        tbody.innerHTML = results.map(r => {
            const isWin = processes.length > 0 && Math.abs(r[rank] - winner[rank]) < 1e-9;
            return `
                <tr class="${isWin ? 'bg-[#FFD600]/10' : 'hover:bg-[#1C1C1C]'} transition-colors">
                    <td class="py-3 px-5 font-semibold text-[#F5F5F5] whitespace-nowrap">
                        ${r.label}
                        ${isWin ? '<span class="ml-2 px-2 py-0.5 text-[10px] font-bold bg-[#FFD600] text-[#0A0A0A] rounded-full">Ganador</span>' : ''}
                    </td>
                    <td class="py-3 px-4 text-center font-mono font-bold text-[#FFD600]">${r.avgWT.toFixed(2)}</td>
                    <td class="py-3 px-4 text-center font-mono font-semibold text-sky-400">${r.avgTAT.toFixed(2)}</td>
                    <td class="py-3 px-4 text-center font-mono text-emerald-400">${r.avgRT.toFixed(2)}</td>
                    <td class="py-3 px-4 text-center font-mono text-[#F5F5F5]">${r.cpuUtil.toFixed(1)}%</td>
                    <td class="py-3 px-4 text-center font-mono text-[#A0A0A0]">${r.throughput.toFixed(2)} p/u</td>
                    <td class="py-3 px-4 text-center font-mono text-[#A0A0A0]">${r.switches}</td>
                </tr>`;
        }).join('');
    }

    const canvas = document.getElementById('compare-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    const ctx = canvas.getContext('2d');
    if (compareChartInstance) compareChartInstance.destroy();

    compareChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: results.map(r => r.label),
            datasets: [
                { label: 'Espera Prom. (WT)', data: results.map(r => Number(r.avgWT.toFixed(2))), backgroundColor: '#FFD600', borderRadius: 6 },
                { label: 'Retorno Prom. (TAT)', data: results.map(r => Number(r.avgTAT.toFixed(2))), backgroundColor: '#38BDF8', borderRadius: 6 },
                { label: 'Respuesta Prom.', data: results.map(r => Number(r.avgRT.toFixed(2))), backgroundColor: '#10B981', borderRadius: 6 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#F5F5F5', usePointStyle: true, padding: 16, font: { family: 'Inter', size: 12 } } }
            },
            scales: {
                y: { beginAtZero: true, grid: { color: '#2A2A2A' }, ticks: { color: '#A0A0A0', font: { family: 'JetBrains Mono' } } },
                x: { grid: { display: false }, ticks: { color: '#F5F5F5', font: { family: 'Inter', weight: '600' } } }
            }
        }
    });
}
