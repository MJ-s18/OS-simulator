/* Exportación a Excel (.xlsx) con formato, colores y Gantt visual (usa ExcelJS) */
async function exportXLSX() {
    if (!simResult || !simResult.stats.length) return showToast('No hay resultados para exportar', 'error');
    if (typeof ExcelJS === 'undefined') return showToast('No cargó ExcelJS (¿sin internet?)', 'error');

    const wb = new ExcelJS.Workbook();
    wb.creator = 'OS Scheduler Studio';
    const m = simResult.metrics, T = m.totalTime;
    const argb = h => 'FF' + h.replace('#', '').toUpperCase();
    const fill = c => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: c } });
    const thin = { style: 'thin', color: { argb: 'FF2A2A2A' } };
    const box = { top: thin, left: thin, bottom: thin, right: thin };

    const head = row => {
        row.eachCell(c => {
            c.fill = fill('FF141414');
            c.font = { bold: true, color: { argb: 'FFFFD600' } };
            c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            c.border = box;
        });
        row.height = 28;
    };

    const body = (row, zebra) => row.eachCell(c => {
        c.border = box;
        c.alignment = { horizontal: 'center', vertical: 'middle' };
        if (zebra) c.fill = fill('FFF8FAFC');
    });

    const sheet = (name, title, sub, span, widths) => {
        const ws = wb.addWorksheet(name, { views: [{ showGridLines: false }] });
        ws.columns = widths.map(w => ({ width: w }));
        ws.mergeCells(1, 1, 1, span);
        ws.getCell(1, 1).value = title;
        ws.getCell(1, 1).font = { size: 15, bold: true, color: { argb: 'FFFFD600' } };
        ws.getCell(1, 1).fill = fill('FF0A0A0A');
        ws.getCell(1, 1).alignment = { vertical: 'middle', indent: 1 };
        ws.getRow(1).height = 34;
        ws.mergeCells(2, 1, 2, span);
        ws.getCell(2, 1).value = sub;
        ws.getCell(2, 1).font = { italic: true, color: { argb: 'FF52525B' } };
        return ws;
    };

    const algo = algoLabel(), when = new Date().toLocaleString('es-BO');

    // 1. Resumen
    let ws = sheet('Resumen', 'OS Scheduler Studio · Resumen', `${algo} · generado ${when}`, 3, [34, 22, 46]);
    const kpis = [
        ['Algoritmo', algo, ''],
        ['Procesos', processes.length, ''],
        ['Tiempo total (u.t.)', T, 'Hasta que termina el último proceso'],
        ['Espera promedio (WT)', m.avgWT, 'WT = TAT - BT; BT = ráfaga total de CPU'],
        ['Retorno promedio (TAT)', m.avgTAT, 'TAT = CT - AT; AT = instante de llegada'],
        ['Respuesta promedio', m.avgRT, 'Primer inicio - AT'],
        ['Uso de CPU (%)', m.cpuUtil, '(Σ Ráfagas / tiempo total) × 100'],
        ['Throughput (proc/u.t.)', m.throughput, 'Procesos terminados por unidad de tiempo'],
        ['Cambios de contexto', m.switches, 'Cambios entre procesos distintos']
    ];
    kpis.forEach((k, i) => {
        const r = ws.getRow(4 + i);
        r.values = k;
        body(r, i % 2);
        r.getCell(1).font = { bold: true };
        r.getCell(1).alignment = { horizontal: 'left', indent: 1 };
        r.getCell(3).font = { italic: true, color: { argb: 'FF64748B' } };
        r.getCell(3).alignment = { horizontal: 'left', indent: 1 };
        r.getCell(2).font = { bold: true, color: { argb: 'FF141414' } };
        if (typeof k[1] === 'number' && !Number.isInteger(k[1])) r.getCell(2).numFmt = '0.00';
    });

    // 2. Procesos
    ws = sheet('Procesos', 'Resultados por proceso · fórmulas desarrolladas', algo, 10, [14, 13, 13, 12, 16, 16, 25, 25, 16, 15]);
    head(Object.assign(ws.getRow(4), {
        values: ['Proceso', 'Llegada (AT)', 'Ráfaga (BT)', 'Inicio', 'Finalización (CT)', 'Retorno (TAT)', 'Procedimiento TAT = CT - AT', 'Espera (WT)', 'Procedimiento WT = TAT - BT', 'Respuesta']
    }));
    simResult.stats.forEach((s, i) => {
        const r = ws.getRow(5 + i);
        r.values = [s.id, s.arrival, s.burst, s.start, s.finish, s.turnaround,
            `TAT(${s.id}) = CT - AT = ${s.finish} - ${s.arrival} = ${s.turnaround}`,
            s.waiting, `WT(${s.id}) = TAT - BT = ${s.turnaround} - ${s.burst} = ${s.waiting}`, s.response];
        body(r, i % 2);
        r.height = 32;
        [7, 9].forEach(col => {
            r.getCell(col).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
            r.getCell(col).font = { name: 'Consolas', color: { argb: 'FF166534' }, bold: true };
        });
        r.getCell(1).fill = fill(argb(s.color));
        r.getCell(1).font = { bold: true, color: { argb: 'FF0A0A0A' } };
    });
    const n = simResult.stats.length;
    const totalTR = simResult.stats.reduce((sum, s) => sum + s.turnaround, 0);
    const totalTE = simResult.stats.reduce((sum, s) => sum + s.waiting, 0);
    const ar = ws.getRow(5 + n);
    ar.values = ['PROMEDIO', '', '', '', '', m.avgTAT, `TAT_promedio = ${totalTR} / ${n} = ${m.avgTAT.toFixed(2)}`, m.avgWT, `WT_promedio = ${totalTE} / ${n} = ${m.avgWT.toFixed(2)}`, m.avgRT];
    body(ar);
    ar.eachCell(c => {
        c.fill = fill('FFFEF08A');
        c.font = { bold: true, color: { argb: 'FF0A0A0A' } };
    });
    [6, 7, 8].forEach(k => ar.getCell(k).numFmt = '0.00');
    ws.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];

    // 3. Gantt visual
    ws = sheet('Gantt', 'Diagrama de Gantt', `${algo} · cada columna = 1 unidad de tiempo`, T + 1, [12, ...Array(T).fill(4.2)]);
    head(Object.assign(ws.getRow(4), { values: ['Proceso', ...Array.from({ length: T }, (_, i) => i)] }));
    const rowsG = [...simResult.stats.map(s => ({ id: s.id, color: s.color })), { id: 'IDLE', color: '#CBD5E1' }];
    rowsG.forEach((p, i) => {
        const r = ws.getRow(5 + i);
        r.getCell(1).value = p.id;
        r.getCell(1).font = { bold: true };
        r.height = 22;
        for (let t = 0; t < T; t++) {
            const c = r.getCell(2 + t);
            const run = simResult.timeline[t].runningId || 'IDLE';
            c.border = box;
            if (run === p.id) c.fill = fill(argb(p.color));
        }
        r.getCell(1).border = box;
        r.getCell(1).alignment = { horizontal: 'center' };
    });
    ws.getCell(7 + rowsG.length, 1).value = 'Lectura: lee cada fila de izquierda a derecha; las celdas de color indican cuándo ese proceso usa la CPU.';
    ws.getCell(7 + rowsG.length, 1).font = { italic: true, color: { argb: 'FF64748B' } };
    ws.views = [{ state: 'frozen', xSplit: 1, ySplit: 4, showGridLines: false }];

    // 4. Comparativa
    ws = sheet('Comparativa', 'Comparativa de algoritmos', 'Mismos procesos · FIFO, SJF, SRTF y RP · verde = mejor valor', 7, [28, 15, 15, 16, 13, 14, 14]);
    head(Object.assign(ws.getRow(4), { values: ['Algoritmo', 'Espera prom. (WT)', 'Retorno prom. (TAT)', 'Respuesta prom.', 'Uso CPU (%)', 'Throughput', 'Cambios ctx.'] }));
    const res = getVariants().map(v => ({ label: v.label, ...runScheduler(v.key, processes, { ...config, ...v.cfg }).metrics }));
    const keys = ['avgWT', 'avgTAT', 'avgRT', 'cpuUtil', 'throughput', 'switches'];
    const best = keys.map(k => (k === 'cpuUtil' || k === 'throughput') ? Math.max(...res.map(r => r[k])) : Math.min(...res.map(r => r[k])));
    res.forEach((r, i) => {
        const row = ws.getRow(5 + i);
        row.values = [r.label, ...keys.map(k => r[k])];
        body(row, i % 2);
        row.getCell(1).font = { bold: true };
        row.getCell(1).alignment = { horizontal: 'left', indent: 1 };
        keys.forEach((k, j) => {
            const c = row.getCell(2 + j);
            c.numFmt = j === 5 ? '0' : '0.00';
            if (Math.abs(r[k] - best[j]) < 1e-9) {
                c.fill = fill('FFDCFCE7');
                c.font = { bold: true, color: { argb: 'FF166534' } };
            }
        });
    });

    // 5. Línea de tiempo
    ws = sheet('Línea de tiempo', 'Terminal Narradora · Traza Paso a Paso', algo, 5, [8, 12, 24, 22, 85]);
    head(Object.assign(ws.getRow(4), { values: ['t', 'En CPU', 'Cola de listos', 'Terminados', 'Qué ocurre'] }));
    simResult.timeline.forEach((x, i) => {
        const r = ws.getRow(5 + i);
        const events = x.terminalEvents || [{ text: x.narration }];
        r.values = [x.t, x.runningId || 'IDLE', x.readyQueue.join(' ') || '—', x.completed.join(' ') || '—', events.map(e => e.text).join(' | ')];
        body(r, i % 2);
        r.getCell(5).alignment = { horizontal: 'left', wrapText: true };
        r.getCell(5).font = { name: 'Consolas', color: { argb: 'FF166534' } };
        r.height = Math.max(24, Math.min(72, 18 * Math.ceil(String(r.getCell(5).value).length / 100)));
    });
    ws.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];

    const buf = await wb.xlsx.writeBuffer();
    download(`scheduler_${activeAlgo.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.xlsx`, buf, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    showToast('Excel descargado (5 hojas)');
    closeExport();
}
