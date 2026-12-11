/* Exportación CSV / JSON / Reporte / Imagen PNG / Copiar */
function algoLabel() {
    if (activeAlgo === 'SJF') {
        return config.preemptive ? 'SJF Expropiativo (SRTF)' : 'SJF (No Expropiativo)';
    }
    if (activeAlgo === 'RP') {
        return `RP (Round Robin · Quantum=${config.rpQuantum})`;
    }
    return 'FIFO (First-In, First-Out · No Expropiativo)';
}

function csvCell(v, d, dec) {
    if (typeof v === 'number') {
        const x = String(+v.toFixed(3));
        return dec === ',' ? x.replace('.', ',') : x;
    }
    let x = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(x)) x = "'" + x;
    return /["\n\r;,]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
}

function buildCSV(o) {
    const d = o.delim, dec = o.dec, L = [], m = simResult.metrics;
    const row = a => L.push(a.map(c => csvCell(c, d, dec)).join(d));
    const sec = t => { if (L.length) L.push(''); row([t]); };

    if (o.params) {
        sec('PARÁMETROS');
        row(['Algoritmo', algoLabel()]);
        row(['Modo Expropiación', config.preemptive ? 'Expropiativo' : 'No Expropiativo']);
        row(['Quantum RP', config.rpQuantum]);
        row(['Generado', new Date().toLocaleString('es-BO')]);
        row(['Procesos', processes.length]);
        row(['Tiempo total (u.t.)', m.totalTime]);
        row(['Cambios de contexto', m.switches]);
    }
    if (o.procs) {
        sec('RESULTADOS POR PROCESO');
        row(['Proceso', 'Llegada (AT)', 'Ráfaga (BT)', 'Inicio', 'Finalización (CT)', 'Retorno (TAT = CT - AT)', 'Espera (WT = TAT - BT)', 'Respuesta']);
        simResult.stats.forEach(s => row([s.id, s.arrival, s.burst, s.start, s.finish, s.turnaround, s.waiting, s.response]));
        row(['PROMEDIO', '', '', '', '', m.avgTAT, m.avgWT, m.avgRT]);
        sec('MÉTRICAS GLOBALES');
        row(['Uso de CPU (%)', m.cpuUtil]);
        row(['Throughput (procesos/u.t.)', m.throughput]);
    }
    if (o.gantt) {
        sec('DIAGRAMA DE GANTT');
        row(['Proceso', 'Inicio', 'Fin', 'Duración']);
        simResult.gantt.forEach(b => row([b.id || 'IDLE', b.start, b.end, b.end - b.start]));
    }
    if (o.compare) {
        sec('COMPARATIVA DE ALGORITMOS');
        row(['Algoritmo', 'Espera prom. (WT)', 'Retorno prom. (TAT)', 'Respuesta prom.', 'Uso CPU (%)', 'Throughput', 'Cambios ctx.']);
        getVariants().forEach(v => {
            const r = runScheduler(v.key, processes, { ...config, ...v.cfg }).metrics;
            row([v.label, r.avgWT, r.avgTAT, r.avgRT, r.cpuUtil, r.throughput, r.switches]);
        });
    }
    if (o.timeline) {
        sec('LÍNEA DE TIEMPO (TERMINAL NARRADORA)');
        row(['t', 'En CPU', 'Cola de listos', 'Terminados', 'Narración']);
        simResult.timeline.forEach(x => row([x.t, x.runningId || 'IDLE', x.readyQueue.join(' '), x.completed.join(' '), x.narration]));
    }
    return '\uFEFF' + L.join('\r\n');
}

function buildReportMarkdown() {
    const m = simResult.metrics;
    const lines = [
        `# Reporte de Simulación — OS Scheduler Studio`,
        `- **Algoritmo:** ${algoLabel()}`,
        `- **Procesos:** ${processes.length}`,
        `- **Tiempo total:** ${m.totalTime} u.t.`,
        `- **Promedio Tiempo de Espera (WT):** ${m.avgWT.toFixed(2)} u`,
        `- **Promedio Tiempo de Retorno (TAT):** ${m.avgTAT.toFixed(2)} u`,
        `- **Uso de CPU:** ${m.cpuUtil.toFixed(1)}%`,
        ``,
        `## Tabla de Resultados y Fórmulas`,
        `| Proceso | AT | BT | Inicio | CT | TAT (CT - AT) | WT (TAT - BT) |`,
        `|---|---:|---:|---:|---:|---|---|`,
        ...simResult.stats.map(s => `| ${s.id} | ${s.arrival} | ${s.burst} | ${s.start} | ${s.finish} | ${s.turnaround} (${s.finish}-${s.arrival}) | ${s.waiting} (${s.turnaround}-${s.burst}) |`),
        ``,
        `## Diagrama de Gantt`,
        simResult.gantt.map(b => `[${b.id || 'IDLE'}: ${b.start}→${b.end}]`).join(' '),
        ``,
        `## Traza Paso a Paso`,
        ...simResult.timeline.map(x => `- ${x.narration}`)
    ];
    return lines.join('\n');
}

function exportPNG() {
    if (!simResult || simResult.stats.length === 0) return showToast('No hay resultados para exportar', 'error');
    const T = Math.max(1, simResult.metrics.totalTime);
    const UNIT = 38;
    const width = Math.max(820, 120 + T * UNIT);
    const rows = simResult.stats.length;
    const height = 280 + rows * 28;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Fondo Negro Carbón
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(0, 0, width, height);

    // Marco superior Amarillo Eléctrico
    ctx.fillStyle = '#FFD600';
    ctx.fillRect(0, 0, width, 6);

    ctx.fillStyle = '#FFD600';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText(`OS Scheduler Studio · ${algoLabel()}`, 32, 42);

    ctx.fillStyle = '#A0A0A0';
    ctx.font = '13px monospace';
    ctx.fillText(`Prom. Espera (WT): ${simResult.metrics.avgWT.toFixed(2)} u   |   Prom. Retorno (TAT): ${simResult.metrics.avgTAT.toFixed(2)} u   |   Uso CPU: ${simResult.metrics.cpuUtil.toFixed(1)}%`, 32, 68);

    // Gantt
    const gx = 32, gy = 98, gh = 52;
    ctx.strokeStyle = '#2A2A2A';
    ctx.strokeRect(gx, gy, T * UNIT, gh);

    simResult.gantt.forEach(b => {
        const x = gx + b.start * UNIT;
        const w = (b.end - b.start) * UNIT;
        ctx.fillStyle = b.id ? b.color : '#1C1C1C';
        ctx.fillRect(x, gy, w, gh);
        ctx.strokeStyle = '#0A0A0A';
        ctx.strokeRect(x, gy, w, gh);
        ctx.fillStyle = b.id ? '#0A0A0A' : '#A0A0A0';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.id || 'IDLE', x + w / 2, gy + 31);
    });

    ctx.textAlign = 'center';
    ctx.font = '11px monospace';
    ctx.fillStyle = '#A0A0A0';
    for (let t = 0; t <= T; t++) {
        ctx.fillText(String(t), gx + t * UNIT, gy + gh + 18);
    }

    // Tabla resumen
    ctx.textAlign = 'left';
    let ty = 205;
    ctx.fillStyle = '#FFD600';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('PROC     AT        BT        CT        TAT (CT-AT)        WT (TAT-BT)', 32, ty);
    ty += 12;
    ctx.strokeStyle = '#2A2A2A';
    ctx.beginPath(); ctx.moveTo(32, ty); ctx.lineTo(width - 32, ty); ctx.stroke();
    ty += 22;

    ctx.font = '13px monospace';
    simResult.stats.forEach(s => {
        ctx.fillStyle = s.color;
        ctx.fillRect(32, ty - 11, 10, 10);
        ctx.fillStyle = '#F5F5F5';
        const line = `${s.id.padEnd(7)}  ${String(s.arrival).padEnd(8)}  ${String(s.burst).padEnd(8)}  ${String(s.finish).padEnd(8)}  ${String(s.turnaround).padEnd(3)} (${s.finish}-${s.arrival})`.padEnd(56) + `${s.waiting} (${s.turnaround}-${s.burst})`;
        ctx.fillText(line, 50, ty);
        ty += 26;
    });

    canvas.toBlob(blob => {
        if (!blob) return showToast('No se pudo generar la imagen', 'error');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `scheduler_${activeAlgo.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Imagen PNG descargada');
        closeExport();
    }, 'image/png');
}

function download(name, text, mime) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportOpts() {
    const g = id => document.getElementById(id).checked;
    const excel = document.getElementById('exp-fmt').value === 'excel';
    return {
        delim: excel ? ';' : ',',
        dec: excel ? ',' : '.',
        params: g('exp-params'),
        procs: g('exp-procs'),
        gantt: g('exp-gantt'),
        compare: g('exp-compare'),
        timeline: g('exp-timeline')
    };
}

function openExport() {
    if (!simResult || simResult.stats.length === 0) return showToast('No hay resultados para exportar', 'error');
    document.getElementById('export-modal').classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeExport() {
    const m = document.getElementById('export-modal');
    if (m) m.classList.add('hidden');
}

function doExport(kind) {
    const base = `scheduler_${activeAlgo.toLowerCase()}_${new Date().toISOString().slice(0, 10)}`;
    if (kind === 'csv') {
        download(base + '.csv', buildCSV(exportOpts()), 'text/csv;charset=utf-8');
    } else if (kind === 'json') {
        download(base + '.json', JSON.stringify({
            algoritmo: algoLabel(),
            config,
            procesos: processes.map(({ id, arrival, burst }) => ({ id, arrival, burst })),
            resultados: simResult.stats.map(({ color, ...r }) => r),
            metricas: simResult.metrics,
            gantt: simResult.gantt.map(({ color, ...b }) => b)
        }, null, 2), 'application/json');
    } else if (kind === 'report') {
        download(base + '_reporte.md', buildReportMarkdown(), 'text/markdown;charset=utf-8');
    } else if (kind === 'copy') {
        const t = [
            'Proceso\tAT\tBT\tInicio\tCT\tTAT\tWT\tRespuesta',
            ...simResult.stats.map(s => [s.id, s.arrival, s.burst, s.start, s.finish, s.turnaround, s.waiting, s.response].join('\t'))
        ].join('\n');
        navigator.clipboard.writeText(t).then(
            () => showToast('Tabla copiada: pégala en Excel o Docs'),
            () => showToast('No se pudo copiar', 'error')
        );
        return;
    }
    showToast('Archivo descargado');
    closeExport();
}
