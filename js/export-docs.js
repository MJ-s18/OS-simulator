/* Exportación a PDF (.pdf con jsPDF + respaldo print) y Word (.docx OOXML nativo sin dependencias) */

function exportOptsSafe() {
    if (typeof exportOpts === 'function') return exportOpts();
    return { params: true, procs: true, gantt: true, compare: true, timeline: true };
}

function hexToRgb(hex) {
    const clean = String(hex || '#FFD600').replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/* ================================================== */
/* EXPORTACIÓN A PDF                                  */
/* ================================================== */
function exportPDF() {
    if (!simResult || !simResult.stats.length) return showToast('No hay resultados para exportar', 'error');

    if (typeof window.jspdf === 'undefined' || !window.jspdf.jsPDF) {
        closeExport();
        showToast('jsPDF no disponible sin internet; abriendo vista de impresión PDF');
        setTimeout(() => window.print(), 250);
        return;
    }

    const opts = exportOptsSafe();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 14;
    const contentW = pageW - margin * 2;
    const m = simResult.metrics;
    const algo = algoLabel();
    const when = new Date().toLocaleString('es-BO');

    let y = 0;
    const ensureSpace = (needed) => {
        if (y + needed > pageH - 14) {
            doc.addPage();
            y = 16;
        }
    };

    // Encabezado Negro + Amarillo Eléctrico
    doc.setFillColor(10, 10, 10);
    doc.rect(0, 0, pageW, 28, 'F');
    doc.setFillColor(255, 214, 0);
    doc.rect(0, 0, pageW, 2.5, 'F');

    doc.setTextColor(255, 214, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('OS Scheduler Studio — Reporte de Simulación', margin, 13);

    doc.setTextColor(220, 220, 220);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`${algo}   ·   Generado: ${when}`, margin, 21);

    y = 35;

    // Parámetros & KPIs
    if (opts.params) {
        const kpis = [
            { label: 'Espera Prom. (WT)', val: `${m.avgWT.toFixed(2)} u` },
            { label: 'Retorno Prom. (TAT)', val: `${m.avgTAT.toFixed(2)} u` },
            { label: 'Uso de CPU', val: `${m.cpuUtil.toFixed(1)}%` },
            { label: 'Tiempo / Cambios', val: `${m.totalTime} u · ${m.switches} ctx` }
        ];
        const cardW = (contentW - 9) / 4;
        kpis.forEach((k, i) => {
            const x = margin + i * (cardW + 3);
            doc.setFillColor(245, 246, 248);
            doc.setDrawColor(210, 214, 220);
            doc.roundedRect(x, y, cardW, 17, 2, 2, 'FD');
            doc.setTextColor(95, 102, 114);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.text(k.label.toUpperCase(), x + 3, y + 6);
            doc.setTextColor(15, 23, 42);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.text(k.val, x + 3, y + 13.5);
        });
        y += 24;
    }

    // Equivalencias de nomenclatura y fórmulas didácticas.
    ensureSpace(22);
    doc.setFillColor(255, 248, 204);
    doc.setDrawColor(255, 214, 0);
    doc.roundedRect(margin, y, contentW, 17, 2, 2, 'FD');
    doc.setTextColor(25, 25, 25);
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.text('CT = instante de finalización · AT = llegada · BT = ráfaga de CPU', margin + 3, y + 5);
    doc.text('TAT = CT − AT     |     WT = TAT − BT', margin + 3, y + 11);
    y += 22;

    // Diagrama de Gantt Vectorial
    if (opts.gantt && simResult.gantt.length > 0) {
        ensureSpace(34);
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Diagrama de Gantt', margin, y);
        y += 5;

        const T = Math.max(1, m.totalTime);
        const unitW = contentW / T;
        const barH = 12;

        simResult.gantt.forEach(b => {
            const bx = margin + b.start * unitW;
            const bw = (b.end - b.start) * unitW;
            if (b.id) {
                const [r, g, bl] = hexToRgb(b.color);
                doc.setFillColor(r, g, bl);
            } else {
                doc.setFillColor(226, 232, 240);
            }
            doc.setDrawColor(30, 41, 59);
            doc.rect(bx, y, bw, barH, 'FD');

            if (bw >= 5.5) {
                doc.setTextColor(10, 10, 10);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(bw >= 10 ? 8.5 : 6.5);
                doc.text(b.id || 'IDLE', bx + bw / 2, y + 7.5, { align: 'center' });
            }
        });

        // Marcas de tiempo
        doc.setTextColor(71, 85, 105);
        doc.setFont('courier', 'normal');
        doc.setFontSize(7.5);
        const stepTick = T > 26 ? Math.ceil(T / 20) : 1;
        for (let t = 0; t <= T; t += stepTick) {
            doc.text(String(t), margin + t * unitW, y + barH + 4.5, { align: 'center' });
        }
        if (T % stepTick !== 0) {
            doc.text(String(T), margin + T * unitW, y + barH + 4.5, { align: 'center' });
        }
        y += barH + 12;
    }

    // Tabla de Resultados Didáctica
    if (opts.procs) {
        ensureSpace(26 + simResult.stats.length * 8);
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Tabla de Resultados por Proceso (con Fórmulas)', margin, y);
        y += 4;

        const cols = [24, 18, 18, 18, 20, 32, 32, 20]; // sum = 182 = contentW
        const headers = ['Proceso', 'AT', 'BT', 'Inicio', 'CT', 'TAT (CT - AT)', 'WT (TAT - BT)', 'Resp.'];
        const drawRow = (cells, isHead = false, isFoot = false, zebra = false) => {
            ensureSpace(8.5);
            const rowH = 7.5;
            if (isHead) doc.setFillColor(20, 20, 20);
            else if (isFoot) doc.setFillColor(254, 240, 138);
            else if (zebra) doc.setFillColor(248, 250, 252);
            else doc.setFillColor(255, 255, 255);

            doc.setDrawColor(215, 220, 226);
            doc.rect(margin, y, contentW, rowH, 'FD');

            let cx = margin;
            cells.forEach((txt, idx) => {
                if (isHead) doc.setTextColor(255, 214, 0);
                else doc.setTextColor(15, 23, 42);
                doc.setFont('helvetica', (isHead || isFoot || idx === 0) ? 'bold' : 'normal');
                doc.setFontSize(isHead ? 8 : 8.5);
                const align = idx === 0 ? 'left' : 'center';
                const tx = idx === 0 ? cx + 2.5 : cx + cols[idx] / 2;
                doc.text(String(txt), tx, y + 5, { align });
                cx += cols[idx];
            });
            y += rowH;
        };

        drawRow(headers, true);
        simResult.stats.forEach((s, i) => {
            drawRow([
                s.id, s.arrival, s.burst, s.start, s.finish,
                `${s.turnaround} (${s.finish}-${s.arrival})`,
                `${s.waiting} (${s.turnaround}-${s.burst})`,
                s.response
            ], false, false, i % 2 === 1);
        });
        drawRow([
            'PROMEDIO', '-', '-', '-', '-',
            `${m.avgTAT.toFixed(2)} u`,
            `${m.avgWT.toFixed(2)} u`,
            `${m.avgRT.toFixed(2)} u`
        ], false, true);
        y += 8;
    }

    // Comparativa
    if (opts.compare && typeof getVariants === 'function') {
        const variants = getVariants().map(v => ({ label: v.label, m: runScheduler(v.key, processes, { ...config, ...v.cfg }).metrics }));
        ensureSpace(24 + variants.length * 8);
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Comparativa de Algoritmos', margin, y);
        y += 4;

        const cCols = [58, 25, 25, 25, 24, 25];
        const cHeads = ['Algoritmo', 'Prom. WT', 'Prom. TAT', 'Resp.', 'Uso CPU', 'Cambios'];
        const drawCmp = (cells, isHead = false, zebra = false) => {
            ensureSpace(8);
            const rowH = 7.5;
            if (isHead) doc.setFillColor(20, 20, 20);
            else if (zebra) doc.setFillColor(248, 250, 252);
            else doc.setFillColor(255, 255, 255);
            doc.setDrawColor(215, 220, 226);
            doc.rect(margin, y, contentW, rowH, 'FD');
            let cx = margin;
            cells.forEach((txt, idx) => {
                doc.setTextColor(isHead ? 255 : 15, isHead ? 214 : 23, isHead ? 0 : 42);
                doc.setFont('helvetica', (isHead || idx === 0) ? 'bold' : 'normal');
                doc.setFontSize(8);
                const tx = idx === 0 ? cx + 2.5 : cx + cCols[idx] / 2;
                doc.text(String(txt), tx, y + 5, { align: idx === 0 ? 'left' : 'center' });
                cx += cCols[idx];
            });
            y += rowH;
        };

        drawCmp(cHeads, true);
        variants.forEach((v, i) => {
            drawCmp([
                v.label,
                `${v.m.avgWT.toFixed(2)} u`,
                `${v.m.avgTAT.toFixed(2)} u`,
                `${v.m.avgRT.toFixed(2)} u`,
                `${v.m.cpuUtil.toFixed(1)}%`,
                v.m.switches
            ], false, i % 2 === 1);
        });
        y += 8;
    }

    // Traza Terminal Narradora
    if (opts.timeline && simResult.timeline.length > 0) {
        ensureSpace(20);
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Traza de la Terminal Narradora', margin, y);
        y += 5;

        doc.setFont('courier', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(51, 65, 85);

        simResult.timeline.forEach(snap => {
            const events = snap.terminalEvents || [{ text: snap.narration }];
            const textBlock = `[t=${snap.t}] ` + events.map(e => e.text).join(' | ');
            const wrapped = doc.splitTextToSize(textBlock, contentW);
            ensureSpace(wrapped.length * 4 + 2);
            doc.text(wrapped, margin, y);
            y += wrapped.length * 4 + 1.5;
        });
    }

    const fileName = `scheduler_${activeAlgo.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(fileName);
    showToast('PDF descargado');
    closeExport();
}

/* ================================================== */
/* EXPORTACIÓN A WORD (.docx OOXML NATIVO)            */
/* ================================================== */
function escXml(s) {
    return String(s ?? '')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function crc32Bytes(buf) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) {
        crc ^= buf[i];
        for (let j = 0; j < 8; j++) {
            crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
        }
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function buildZipStore(entries) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
        const nameBytes = enc.encode(entry.name);
        const dataBytes = typeof entry.data === 'string' ? enc.encode(entry.data) : entry.data;
        const crc = crc32Bytes(dataBytes);

        // Local file header (30 bytes + name)
        const lh = new Uint8Array(30 + nameBytes.length);
        const lv = new DataView(lh.buffer);
        lv.setUint32(0, 0x04034B50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true); // UTF-8
        lv.setUint16(8, 0, true);      // STORE
        lv.setUint16(10, 0, true);
        lv.setUint16(12, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, dataBytes.length, true);
        lv.setUint32(22, dataBytes.length, true);
        lv.setUint16(26, nameBytes.length, true);
        lv.setUint16(28, 0, true);
        lh.set(nameBytes, 30);

        localParts.push(lh, dataBytes);

        // Central directory header (46 bytes + name)
        const ch = new Uint8Array(46 + nameBytes.length);
        const cv = new DataView(ch.buffer);
        cv.setUint32(0, 0x02014B50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint16(12, 0, true);
        cv.setUint16(14, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, dataBytes.length, true);
        cv.setUint32(24, dataBytes.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        ch.set(nameBytes, 46);

        centralParts.push(ch);
        offset += lh.length + dataBytes.length;
    }

    const centralSize = centralParts.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const p of [...localParts, ...centralParts, eocd]) {
        out.set(p, pos);
        pos += p.length;
    }
    return out;
}

function buildDocxBytes(sim, algo, cfg, procList, opts, cmpVariants) {
    const m = sim.metrics;
    const when = new Date().toLocaleString('es-BO');

    const wP = (text, { bold = false, size = 21, color = '111827', spaceAfter = 100, align = 'left' } = {}) => `
        <w:p>
            <w:pPr><w:spacing w:after="${spaceAfter}"/><w:jc w:val="${align}"/></w:pPr>
            <w:r>
                <w:rPr>
                    <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
                    ${bold ? '<w:b/>' : ''}
                    <w:color w:val="${color}"/>
                    <w:sz w:val="${size}"/><w:szCs w:val="${size}"/>
                </w:rPr>
                <w:t xml:space="preserve">${escXml(text)}</w:t>
            </w:r>
        </w:p>`;

    const wCell = (text, { width = 1200, fill = '', bold = false, color = '111827', align = 'center', size = 19 } = {}) => `
        <w:tc>
            <w:tcPr>
                <w:tcW w:w="${width}" w:type="dxa"/>
                ${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill.replace('#', '')}"/>` : ''}
                <w:vAlign w:val="center"/>
                <w:tcMar><w:top w:w="90" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tcMar>
            </w:tcPr>
            ${wP(text, { bold, size, color, spaceAfter: 0, align })}
        </w:tc>`;

    const wTable = (rowsXml) => `
        <w:tbl>
            <w:tblPr>
                <w:tblW w:w="9360" w:type="dxa"/>
                <w:tblBorders>
                    <w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
                    <w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
                    <w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
                    <w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>
                    <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
                    <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
                </w:tblBorders>
            </w:tblPr>
            ${rowsXml}
        </w:tbl>`;

    let bodyXml = '';
    // Encabezado
    bodyXml += wTable(`<w:tr>${wCell(`OS Scheduler Studio — Reporte de Simulación`, { width: 9360, fill: '0A0A0A', bold: true, color: 'FFD600', align: 'left', size: 28 })}</w:tr>`);
    bodyXml += wP(`Algoritmo: ${algo}   |   Procesos: ${procList.length}   |   Generado: ${when}`, { size: 19, color: '475569', spaceAfter: 160 });
    bodyXml += wP('CT = instante de finalización; AT = instante de llegada; BT = ráfaga total de CPU. TAT = CT − AT. WT = TAT − BT.', { bold: true, size: 19, color: '7C5A00', spaceAfter: 140 });

    // Parámetros y Resumen
    if (opts.params) {
        bodyXml += wP('1. Resumen y Métricas Globales', { bold: true, size: 24, color: '0A0A0A', spaceAfter: 80 });
        const summaryRows = [
            ['Algoritmo activo', algo, 'Tiempo total', `${m.totalTime} u.t.`],
            ['Promedio Espera (WT)', `${m.avgWT.toFixed(2)} u`, 'Promedio Retorno (TAT)', `${m.avgTAT.toFixed(2)} u`],
            ['Uso de CPU', `${m.cpuUtil.toFixed(1)} %`, 'Cambios de contexto', `${m.switches}`]
        ].map((r, i) => `<w:tr>
            ${wCell(r[0], { width: 2340, fill: i % 2 ? 'F8FAFC' : '', bold: true, align: 'left' })}
            ${wCell(r[1], { width: 2340, fill: i % 2 ? 'F8FAFC' : '', align: 'left' })}
            ${wCell(r[2], { width: 2340, fill: i % 2 ? 'F8FAFC' : '', bold: true, align: 'left' })}
            ${wCell(r[3], { width: 2340, fill: i % 2 ? 'F8FAFC' : '', align: 'left' })}
        </w:tr>`).join('');
        bodyXml += wTable(summaryRows);
        bodyXml += wP('', { spaceAfter: 120 });
    }

    // Gantt Visual en tabla Word
    if (opts.gantt && sim.gantt.length > 0) {
        bodyXml += wP('2. Diagrama de Gantt', { bold: true, size: 24, color: '0A0A0A', spaceAfter: 80 });
        const totalT = Math.max(1, m.totalTime);
        const ganttCells = sim.gantt.map(b => {
            const w = Math.max(300, Math.round(((b.end - b.start) / totalT) * 9360));
            return wCell(`${b.id || 'IDLE'} (${b.start}-${b.end})`, {
                width: w,
                fill: b.id ? b.color : 'E2E8F0',
                bold: true,
                color: '0A0A0A',
                size: 16
            });
        }).join('');
        bodyXml += wTable(`<w:tr>${ganttCells}</w:tr>`);
        bodyXml += wP('', { spaceAfter: 120 });
    }

    // Tabla de Resultados Didáctica
    if (opts.procs) {
        bodyXml += wP('3. Resultados por Proceso (Fórmulas CT, TAT y WT)', { bold: true, size: 24, color: '0A0A0A', spaceAfter: 80 });
        const widths = [1100, 900, 900, 900, 1000, 1780, 1780, 1000];
        const headRow = `<w:tr>${['Proceso', 'AT', 'BT', 'Inicio', 'CT', 'TAT (CT - AT)', 'WT (TAT - BT)', 'Resp.'].map((h, i) =>
            wCell(h, { width: widths[i], fill: '141414', bold: true, color: 'FFD600', size: 18 })
        ).join('')}</w:tr>`;
        const dataRows = sim.stats.map((s, idx) => {
            const f = idx % 2 ? 'F8FAFC' : '';
            const vals = [
                s.id, s.arrival, s.burst, s.start, s.finish,
                `${s.turnaround} (${s.finish}-${s.arrival})`,
                `${s.waiting} (${s.turnaround}-${s.burst})`,
                s.response
            ];
            return `<w:tr>${vals.map((v, i) => wCell(v, { width: widths[i], fill: i === 0 ? s.color : f, bold: i === 0 || i === 5 || i === 6, align: i === 0 ? 'left' : 'center', size: 18 })).join('')}</w:tr>`;
        }).join('');
        const footVals = ['PROMEDIO', '-', '-', '-', '-', `${m.avgTAT.toFixed(2)} u`, `${m.avgWT.toFixed(2)} u`, `${m.avgRT.toFixed(2)} u`];
        const footRow = `<w:tr>${footVals.map((v, i) => wCell(v, { width: widths[i], fill: 'FEF08A', bold: true, size: 18 })).join('')}</w:tr>`;
        bodyXml += wTable(headRow + dataRows + footRow);
        bodyXml += wP('', { spaceAfter: 120 });
    }

    // Comparativa
    if (opts.compare && cmpVariants.length > 0) {
        bodyXml += wP('4. Comparativa de Algoritmos', { bold: true, size: 24, color: '0A0A0A', spaceAfter: 80 });
        const cw = [2960, 1300, 1300, 1200, 1300, 1300];
        const cHead = `<w:tr>${['Algoritmo', 'Prom. WT', 'Prom. TAT', 'Resp.', 'Uso CPU', 'Cambios'].map((h, i) =>
            wCell(h, { width: cw[i], fill: '141414', bold: true, color: 'FFD600', size: 18 })
        ).join('')}</w:tr>`;
        const cRows = cmpVariants.map((v, idx) => {
            const f = idx % 2 ? 'F8FAFC' : '';
            const vals = [v.label, `${v.m.avgWT.toFixed(2)} u`, `${v.m.avgTAT.toFixed(2)} u`, `${v.m.avgRT.toFixed(2)} u`, `${v.m.cpuUtil.toFixed(1)}%`, v.m.switches];
            return `<w:tr>${vals.map((val, i) => wCell(val, { width: cw[i], fill: f, bold: i === 0, align: i === 0 ? 'left' : 'center', size: 18 })).join('')}</w:tr>`;
        }).join('');
        bodyXml += wTable(cHead + cRows);
        bodyXml += wP('', { spaceAfter: 120 });
    }

    // Traza Terminal
    if (opts.timeline && sim.timeline.length > 0) {
        bodyXml += wP('5. Traza Paso a Paso (Terminal Narradora)', { bold: true, size: 24, color: '0A0A0A', spaceAfter: 80 });
        sim.timeline.forEach(snap => {
            const events = snap.terminalEvents || [{ text: snap.narration }];
            bodyXml += wP(`[t=${snap.t}] ${events.map(e => e.text).join(' | ')}`, { size: 18, color: '334155', spaceAfter: 50 });
        });
    }

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
    <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:body>
        ${bodyXml}
        <w:sectPr>
            <w:pgSz w:w="12240" w:h="15840"/>
            <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/>
        </w:sectPr>
    </w:body>
</w:document>`;

    return buildZipStore([
        { name: '[Content_Types].xml', data: contentTypes },
        { name: '_rels/.rels', data: rels },
        { name: 'word/document.xml', data: documentXml }
    ]);
}

function exportWord() {
    if (!simResult || !simResult.stats.length) return showToast('No hay resultados para exportar', 'error');
    const opts = exportOptsSafe();
    const cmpVariants = typeof getVariants === 'function'
        ? getVariants().map(v => ({ label: v.label, m: runScheduler(v.key, processes, { ...config, ...v.cfg }).metrics }))
        : [];
    const bytes = buildDocxBytes(simResult, algoLabel(), config, processes, opts, cmpVariants);
    const name = `scheduler_${activeAlgo.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.docx`;
    download(name, bytes, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    showToast('Documento Word (.docx) descargado');
    closeExport();
}
