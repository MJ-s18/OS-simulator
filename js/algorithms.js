/* Motor de planificación de CPU: FIFO, SJF/SRTF y RP (Round Robin) */

function normalizeAlgo(algo) {
    if (algo === 'FCFS') return 'FIFO';
    if (algo === 'RR') return 'RP';
    return ['FIFO', 'SJF', 'RP'].includes(algo) ? algo : 'FIFO';
}

function selectAlgorithm(algo) {
    stopPlayback();
    activeAlgo = normalizeAlgo(algo);

    document.querySelectorAll('.algo-btn').forEach(btn => {
        btn.classList.remove('bg-[#FFD600]', 'text-[#0A0A0A]', 'border-[#FFD600]', 'shadow-[0_0_18px_rgba(255,214,0,0.25)]');
        btn.classList.add('bg-[#141414]', 'text-[#F5F5F5]', 'border-[#2A2A2A]', 'hover:border-[#FFD600]/60');
    });

    const activeBtn = document.getElementById(`algo-btn-${activeAlgo}`);
    if (activeBtn) {
        activeBtn.classList.remove('bg-[#141414]', 'text-[#F5F5F5]', 'border-[#2A2A2A]', 'hover:border-[#FFD600]/60');
        activeBtn.classList.add('bg-[#FFD600]', 'text-[#0A0A0A]', 'border-[#FFD600]', 'shadow-[0_0_18px_rgba(255,214,0,0.25)]');
    }

    renderAlgoOptions();
    recomputeAndRender(false);
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function syncPreemptiveControls() {
    const sw1 = document.getElementById('switch-preemptive');
    const sw2 = document.getElementById('race-switch-preemptive');
    const lbl1 = document.getElementById('preemptive-mode-label');
    const lbl2 = document.getElementById('race-preemptive-label');
    const q1 = document.getElementById('input-quantum');
    const q2 = document.getElementById('race-input-quantum');
    const fifoWarnRace = document.getElementById('race-fifo-warning');

    if (sw1) sw1.checked = config.preemptive;
    if (sw2) sw2.checked = config.preemptive;
    if (lbl1) {
        lbl1.textContent = config.preemptive ? 'Expropiativo (Preemptive)' : 'No Expropiativo';
        lbl1.className = config.preemptive
            ? 'text-xs font-bold text-[#FFD600]'
            : 'text-xs font-semibold text-[#F5F5F5]';
    }
    if (lbl2) {
        lbl2.textContent = config.preemptive ? 'Expropiativo (SRTF)' : 'No Expropiativo (SJF)';
        lbl2.className = config.preemptive ? 'text-xs font-bold text-[#FFD600]' : 'text-xs font-semibold text-[#F5F5F5]';
    }
    if (q1 && document.activeElement !== q1) q1.value = config.rpQuantum;
    if (q2 && document.activeElement !== q2) q2.value = config.rpQuantum;
    if (fifoWarnRace) fifoWarnRace.classList.toggle('hidden', !config.preemptive);
}

function togglePreemptive(checked) {
    config.preemptive = Boolean(checked);
    renderAlgoOptions();
    recomputeAndRender(false);
    if (activeMainTab === 'race') recomputeRace(true);
    if (activeMainTab === 'compare') renderComparison();
}

function setQuantum(val) {
    config.rpQuantum = Math.min(20, Math.max(1, parseInt(val, 10) || 2));
    renderAlgoOptions();
    recomputeAndRender(false);
    if (activeMainTab === 'race') recomputeRace(true);
    if (activeMainTab === 'compare') renderComparison();
}

function renderAlgoOptions() {
    syncPreemptiveControls();
    const desc = document.getElementById('algo-human-desc');
    const container = document.getElementById('algo-options-container');
    const fifoNotice = document.getElementById('fifo-preemptive-notice');
    if (!desc || !container) return;

    if (fifoNotice) {
        fifoNotice.classList.toggle('hidden', !(activeAlgo === 'FIFO' && config.preemptive));
    }

    if (activeAlgo === 'FIFO') {
        desc.innerHTML = '<strong class="text-[#FFD600]">FIFO (First-In, First-Out):</strong> Primero en entrar, primero en salir. Atiende los procesos estrictamente en el orden en que llegan a la cola, sin interrupciones.';
        container.innerHTML = `
            <div class="p-3 rounded-xl bg-[#0A0A0A] border border-[#2A2A2A] text-[11px] text-[#A0A0A0] flex items-center gap-2">
                <i data-lucide="shield-check" class="w-4 h-4 text-[#FFD600] shrink-0"></i>
                <span>Regla fija: <strong class="text-[#F5F5F5]">No Expropiativo</strong> (un proceso mantiene la CPU hasta finalizar su ráfaga).</span>
            </div>
        `;
    } else if (activeAlgo === 'SJF') {
        desc.innerHTML = config.preemptive
            ? '<strong class="text-[#FFD600]">SJF Expropiativo (SRTF):</strong> <em>Shortest Remaining Time First</em>. Si llega un proceso con menor tiempo restante que el actual, interrumpe y toma la CPU.'
            : '<strong class="text-[#FFD600]">SJF (No Expropiativo):</strong> <em>Shortest Job First</em>. Cuando la CPU queda libre, elige el proceso disponible con la ráfaga más corta y lo ejecuta hasta terminar.';
        container.innerHTML = `
            <div class="p-3 rounded-xl bg-[#0A0A0A] border ${config.preemptive ? 'border-[#FFD600]/50' : 'border-[#2A2A2A]'} text-[11px] text-[#A0A0A0] flex items-center justify-between gap-2">
                <span>Variante activa según interruptor:</span>
                <span class="px-2 py-0.5 rounded-md font-mono font-bold ${config.preemptive ? 'bg-[#FFD600] text-[#0A0A0A]' : 'bg-[#1C1C1C] text-[#F5F5F5] border border-[#2A2A2A]'}">
                    ${config.preemptive ? 'SRTF (Expropiativo)' : 'SJF Clásico'}
                </span>
            </div>
        `;
    } else if (activeAlgo === 'RP') {
        desc.innerHTML = `<strong class="text-[#FFD600]">RP (Round Robin):</strong> Planificación por turnos rotativos con un <strong class="text-[#F5F5F5]">Quantum Q = ${config.rpQuantum}u</strong>. Si el proceso no termina en su turno, es expulsado y reencolado al final.`;
        container.innerHTML = `
            <div class="flex items-center justify-between p-3 bg-[#0A0A0A] rounded-xl border border-[#FFD600]/40">
                <div>
                    <span class="text-xs font-bold text-[#F5F5F5] block">Quantum (Q) para RP</span>
                    <span class="text-[11px] text-[#A0A0A0]">Unidades máximas por turno (defecto: 2)</span>
                </div>
                <div class="flex items-center gap-1.5">
                    <button type="button" onclick="setQuantum(config.rpQuantum - 1)" class="w-7 h-7 rounded-lg bg-[#1C1C1C] hover:bg-[#2A2A2A] border border-[#2A2A2A] text-[#F5F5F5] font-mono font-bold text-sm">-</button>
                    <input id="input-quantum" type="number" min="1" max="20" value="${config.rpQuantum}" onchange="setQuantum(this.value)" class="w-14 text-center font-mono text-sm font-bold bg-[#141414] text-[#FFD600] border border-[#FFD600]/50 rounded-lg py-1 focus:outline-none focus:border-[#FFD600]">
                    <button type="button" onclick="setQuantum(config.rpQuantum + 1)" class="w-7 h-7 rounded-lg bg-[#1C1C1C] hover:bg-[#2A2A2A] border border-[#2A2A2A] text-[#F5F5F5] font-mono font-bold text-sm">+</button>
                </div>
            </div>
        `;
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function runScheduler(algoRaw, procList, cfg) {
    const algo = normalizeAlgo(algoRaw);
    const quantum = Math.max(1, parseInt(cfg?.rpQuantum, 10) || 2);
    const preemptive = Boolean(cfg?.preemptive);

    if (!procList || procList.length === 0) {
        return {
            algo,
            gantt: [],
            timeline: [],
            stats: [],
            metrics: { avgWT: 0, avgTAT: 0, avgRT: 0, cpuUtil: 0, throughput: 0, totalTime: 0, switches: 0 }
        };
    }

    const procs = procList.map((p, idx) => ({
        ...p,
        origIdx: idx,
        remaining: p.burst,
        startTime: null,
        finishTime: null,
        waitSoFar: 0
    }));

    const timeline = [];
    const n = procs.length;
    let completedCount = 0;
    let t = 0;
    let currentProc = null;
    let prevRunningId = null;
    const rrQueue = [];
    let rrQuantumCounter = 0;
    let finishedPrev = [];
    const MAX_T = 2000;

    const pushFinishedEvents = (events, finishedList) => {
        finishedList.forEach(fp => {
            const tf = fp.finishTime;
            const tr = tf - fp.arrival;
            const te = tr - fp.burst;
            events.push({
                type: 'finish',
                text: `✓ ${fp.id} FINALIZA (AT = ${fp.arrival}, BT = ${fp.burst}, CT = ${tf})`
            });
            events.push({
                type: 'formula', kind: 'tat', processId: fp.id, ct: tf, at: fp.arrival, result: tr,
                text: `TAT = CT - AT  ⇒  TAT(${fp.id}) = ${tf} - ${fp.arrival} = ${tr} u`
            });
            events.push({
                type: 'formula', kind: 'wt', processId: fp.id, tat: tr, bt: fp.burst, result: te,
                text: `WT = TAT - BT  ⇒  WT(${fp.id}) = ${tr} - ${fp.burst} = ${te} u`
            });
        });
    };

    while (completedCount < n && t < MAX_T) {
        const terminalEvents = [];
        const plainNotes = [];

        if (finishedPrev.length > 0) {
            pushFinishedEvents(terminalEvents, finishedPrev, t);
            plainNotes.push(`${finishedPrev.map(p => p.id).join(', ')} finaliza en t=${t}`);
            finishedPrev = [];
        }

        const arrivingNow = procs.filter(p => p.arrival === t).sort((a, b) => a.origIdx - b.origIdx);
        if (arrivingNow.length > 0) {
            const descArr = arrivingNow.map(p => `${p.id} (AT = ${p.arrival}, BT = ${p.burst}u)`).join(', ');
            terminalEvents.push({ type: 'arrive', text: `Llega ${descArr}` });
            arrivingNow.forEach(p => terminalEvents.push({
                type: 'math',
                text: `  ↳ Datos ${p.id}: AT = ${p.arrival} u (instante de llegada); BT = ${p.burst} u (ráfaga total de CPU)`
            }));
            plainNotes.push(`Llega ${descArr}`);
        }

        if (algo === 'RP') {
            arrivingNow.forEach(p => rrQueue.push(p));
            if (currentProc && currentProc.remaining > 0 && rrQuantumCounter === quantum) {
                const msg = `${currentProc.id} agota su Quantum (Q=${quantum}), le quedan ${currentProc.remaining}u y vuelve al final de la cola`;
                terminalEvents.push({ type: 'quantum', text: msg });
                plainNotes.push(msg);
                rrQueue.push(currentProc);
                currentProc = null;
                rrQuantumCounter = 0;
            }
        }

        const available = procs.filter(p => p.arrival <= t && p.remaining > 0);
        const prevProc = currentProc;

        if (algo === 'FIFO') {
            if (!currentProc || currentProc.remaining === 0) {
                available.sort((a, b) => (a.arrival - b.arrival) || (a.origIdx - b.origIdx));
                currentProc = available[0] || null;
                if (currentProc) {
                    const others = available.slice(1);
                    const empate = others.some(o => o.arrival === currentProc.arrival);
                    const reason = empate
                        ? `Se selecciona ${currentProc.id}: empata en AT=${currentProc.arrival} y está primero en la lista`
                        : `Se selecciona ${currentProc.id} (AT=${currentProc.arrival}, BT=${currentProc.burst}u) por orden de llegada`;
                    terminalEvents.push({ type: 'decision', text: reason });
                    plainNotes.push(reason);
                }
            } else {
                const reason = `${currentProc.id} continúa en CPU (restan ${currentProc.remaining}u; FIFO es no expropiativo)`;
                terminalEvents.push({ type: 'decision', text: reason });
                plainNotes.push(reason);
            }
        } else if (algo === 'SJF') {
            if (preemptive) {
                available.sort((a, b) =>
                    (a.remaining - b.remaining) ||
                    ((b === currentProc ? 1 : 0) - (a === currentProc ? 1 : 0)) ||
                    (a.arrival - b.arrival) ||
                    (a.origIdx - b.origIdx)
                );
                const chosen = available[0] || null;
                if (chosen) {
                    if (prevProc && prevProc.remaining > 0 && chosen !== prevProc) {
                        const reason = `⚡ EXPROPIACIÓN (SRTF): ${chosen.id} (resta ${chosen.remaining}u) interrumpe a ${prevProc.id} (restan ${prevProc.remaining}u) porque ${chosen.remaining} < ${prevProc.remaining}`;
                        terminalEvents.push({ type: 'preempt', text: reason });
                        plainNotes.push(reason);
                    } else if (chosen !== prevProc) {
                        const runnerUp = available[1];
                        const reason = runnerUp
                            ? `Se selecciona ${chosen.id} porque tiene el menor tiempo restante (${chosen.remaining}u ≤ ${runnerUp.remaining}u de ${runnerUp.id})`
                            : `Se selecciona ${chosen.id} (resta ${chosen.remaining}u) por menor tiempo restante`;
                        terminalEvents.push({ type: 'decision', text: reason });
                        plainNotes.push(reason);
                    } else {
                        const reason = `${chosen.id} continúa en CPU (restan ${chosen.remaining}u; sigue siendo el menor restante)`;
                        terminalEvents.push({ type: 'decision', text: reason });
                        plainNotes.push(reason);
                    }
                }
                currentProc = chosen;
            } else {
                if (!currentProc || currentProc.remaining === 0) {
                    available.sort((a, b) => (a.burst - b.burst) || (a.arrival - b.arrival) || (a.origIdx - b.origIdx));
                    currentProc = available[0] || null;
                    if (currentProc) {
                        const runnerUp = available[1];
                        const reason = runnerUp
                            ? `Se selecciona ${currentProc.id} porque tiene la menor ráfaga (${currentProc.burst}u ≤ ${runnerUp.burst}u de ${runnerUp.id})`
                            : `Se selecciona ${currentProc.id} (BT=${currentProc.burst}u) al quedar libre la CPU`;
                        terminalEvents.push({ type: 'decision', text: reason });
                        plainNotes.push(reason);
                    }
                } else {
                    const reason = `${currentProc.id} continúa en CPU (restan ${currentProc.remaining}u; SJF no expropiativo)`;
                    terminalEvents.push({ type: 'decision', text: reason });
                    plainNotes.push(reason);
                }
            }
        } else if (algo === 'RP') {
            if (!currentProc || currentProc.remaining === 0) {
                currentProc = rrQueue.shift() || null;
                rrQuantumCounter = 0;
                if (currentProc) {
                    const reason = `Se selecciona ${currentProc.id} del frente de la cola (turno Quantum Q=${quantum}, restan ${currentProc.remaining}u)`;
                    terminalEvents.push({ type: 'decision', text: reason });
                    plainNotes.push(reason);
                }
            } else {
                const reason = `${currentProc.id} continúa turno RP (${rrQuantumCounter}/${quantum}u usadas, restan ${currentProc.remaining}u)`;
                terminalEvents.push({ type: 'decision', text: reason });
                plainNotes.push(reason);
            }
        }

        if (!currentProc) {
            terminalEvents.push({ type: 'idle', text: 'CPU inactiva (IDLE) esperando la llegada de procesos' });
            plainNotes.push('CPU inactiva (IDLE)');
        }

        const readyIds = algo === 'RP'
            ? rrQueue.map(p => p.id)
            : available.filter(p => p !== currentProc).map(p => p.id);

        const notArrivedIds = procs.filter(p => p.arrival > t).map(p => p.id);
        const completedIds = procs.filter(p => p.remaining === 0).map(p => p.id);

        terminalEvents.push({
            type: 'queue',
            text: `Cola de listos: [${readyIds.length ? readyIds.join(', ') : 'Vacía'}]`
        });

        const totalAccumWaitBeforeTick = procs.reduce((acc, p) => acc + p.waitSoFar, 0);

        timeline.push({
            t,
            runningId: currentProc ? currentProc.id : null,
            runningColor: currentProc ? currentProc.color : null,
            runningBurst: currentProc ? currentProc.burst : 0,
            runningRemaining: currentProc ? currentProc.remaining : 0,
            notArrived: notArrivedIds,
            readyQueue: readyIds,
            completed: completedIds,
            avgWaitSoFar: totalAccumWaitBeforeTick / n,
            terminalEvents,
            narration: `t=${t}: ${plainNotes.join('. ')}. Cola: [${readyIds.join(', ') || 'Vacía'}].`
        });

        prevRunningId = currentProc ? currentProc.id : null;

        // Acumular espera para procesos que estaban listos en este segundo pero no usaron la CPU
        procs.forEach(p => {
            if (p.arrival <= t && p.remaining > 0 && p !== currentProc) {
                p.waitSoFar += 1;
            }
        });

        if (currentProc) {
            if (currentProc.startTime === null) currentProc.startTime = t;
            currentProc.remaining--;
            if (algo === 'RP') rrQuantumCounter++;

            if (currentProc.remaining === 0) {
                currentProc.finishTime = t + 1;
                finishedPrev.push(currentProc);
                completedCount++;
                currentProc = null;
                rrQuantumCounter = 0;
            }
        }

        t++;
    }

    const stats = procs.map(p => {
        const turnaround = p.finishTime - p.arrival;
        const waiting = turnaround - p.burst;
        const response = p.startTime - p.arrival;
        return {
            id: p.id,
            color: p.color,
            arrival: p.arrival,
            burst: p.burst,
            start: p.startTime,
            finish: p.finishTime,
            turnaround,
            waiting,
            response
        };
    });

    const totalBurst = stats.reduce((acc, s) => acc + s.burst, 0);
    const avgWT = stats.reduce((a, s) => a + s.waiting, 0) / n;
    const avgTAT = stats.reduce((a, s) => a + s.turnaround, 0) / n;
    const avgRT = stats.reduce((a, s) => a + s.response, 0) / n;

    const finalEvents = [];
    if (finishedPrev.length > 0) {
        pushFinishedEvents(finalEvents, finishedPrev);
    }
    const teSum = stats.reduce((a, s) => a + s.waiting, 0);
    const trSum = stats.reduce((a, s) => a + s.turnaround, 0);
    const teList = stats.map(s => s.waiting).join(' + ');
    const trList = stats.map(s => s.turnaround).join(' + ');
    finalEvents.push({
        type: 'summary',
        text: `═══ PROCEDIMIENTO DE PROMEDIOS FINALES (${n} procesos) ═══`
    });
    finalEvents.push({
        type: 'formula',
        kind: 'avg-tat', values: trList, sum: trSum, count: n, result: avgTAT,
        text: `TAT_promedio = (suma de todos los TAT) / cantidad de procesos = (${trList}) / ${n} = ${trSum} / ${n} = ${avgTAT.toFixed(2)} u`
    });
    finalEvents.push({
        type: 'formula',
        kind: 'avg-wt', values: teList, sum: teSum, count: n, result: avgWT,
        text: `WT_promedio = (suma de todos los WT) / cantidad de procesos = (${teList}) / ${n} = ${teSum} / ${n} = ${avgWT.toFixed(2)} u`
    });

    timeline.push({
        t,
        runningId: null,
        runningColor: null,
        runningBurst: 0,
        runningRemaining: 0,
        notArrived: [],
        readyQueue: [],
        completed: procs.map(p => p.id),
        avgWaitSoFar: avgWT,
        terminalEvents: finalEvents,
        narration: `t=${t}: Simulación completada. WT_promedio = ${avgWT.toFixed(2)} u · TAT_promedio = ${avgTAT.toFixed(2)} u.`
    });

    const gantt = [];
    for (let i = 0; i < t; i++) {
        const snap = timeline[i];
        const last = gantt[gantt.length - 1];
        if (last && last.id === snap.runningId) last.end = i + 1;
        else gantt.push({ id: snap.runningId, color: snap.runningColor, start: i, end: i + 1 });
    }

    return {
        algo,
        gantt,
        timeline,
        stats,
        metrics: {
            avgWT,
            avgTAT,
            avgRT,
            cpuUtil: t > 0 ? (totalBurst / t) * 100 : 0,
            throughput: t > 0 ? n / t : 0,
            totalTime: t,
            switches: gantt.filter((b, i) => i > 0 && b.id && gantt[i - 1].id).length
        }
    };
}
