/* Navegación de vistas, tabla didáctica de resultados y notificaciones (toasts) */
function initTheme() {
    document.documentElement.classList.add('dark');
}

function toggleOnboarding(show) {
    const card = document.getElementById('onboarding-card');
    if (!card) return;
    if (show) {
        card.classList.remove('hidden');
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
        card.classList.add('hidden');
    }
}

function switchMainTab(tab) {
    stopPlayback();
    if (typeof stopRacePlayback === 'function') stopRacePlayback();
    activeMainTab = tab;

    ['simulator', 'race', 'compare', 'guide'].forEach(t => {
        const view = document.getElementById(`view-${t}`);
        if (view) view.classList.add('hidden');
        const btn = document.getElementById(`main-tab-${t}`);
        if (btn) {
            btn.classList.remove('bg-[#FFD600]', 'text-[#0A0A0A]', 'font-bold', 'shadow-[0_0_14px_rgba(255,214,0,0.28)]');
            btn.classList.add('text-[#A0A0A0]', 'hover:text-[#F5F5F5]');
        }
    });

    const activeView = document.getElementById(`view-${tab}`);
    if (activeView) activeView.classList.remove('hidden');
    const activeBtn = document.getElementById(`main-tab-${tab}`);
    if (activeBtn) {
        activeBtn.classList.remove('text-[#A0A0A0]', 'hover:text-[#F5F5F5]');
        activeBtn.classList.add('bg-[#FFD600]', 'text-[#0A0A0A]', 'font-bold', 'shadow-[0_0_14px_rgba(255,214,0,0.28)]');
    }

    if (tab === 'race' && typeof recomputeRace === 'function') recomputeRace(true);
    if (tab === 'compare' && typeof renderComparison === 'function') renderComparison();
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function renderDidacticResultsTable(result) {
    const tbody = document.getElementById('results-table-body');
    const tfoot = document.getElementById('results-table-foot');
    if (!tbody || !tfoot) return;

    if (!result || result.stats.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center font-sans text-[#A0A0A0]">Sin resultados para mostrar.</td></tr>`;
        tfoot.innerHTML = '';
        return;
    }

    const m = result.metrics;
    tfoot.innerHTML = `
        <tr class="bg-[#0A0A0A] font-bold text-[#F5F5F5]">
            <td class="py-3 px-4" colspan="5">
                <span class="text-[#FFD600]">PROMEDIO</span>
                <span class="text-[#A0A0A0] font-normal ml-2 text-[11px]">· Cambios de contexto: ${m.switches}</span>
            </td>
            <td class="py-3 px-3 text-center text-[#FFD600] text-sm">${m.avgTAT.toFixed(2)} u</td>
            <td class="py-3 px-3 text-center text-[#FFE64D] text-sm">${m.avgWT.toFixed(2)} u</td>
            <td class="py-3 px-3 text-center text-[#A0A0A0]">${m.avgRT.toFixed(2)} u</td>
        </tr>
    `;

    tbody.innerHTML = result.stats.map(s => `
        <tr class="hover:bg-[#1C1C1C] transition-colors">
            <td class="py-3.5 px-4 font-bold text-[#F5F5F5]">
                <div class="flex items-center gap-2.5">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${s.color}"></span>
                    <span>${escHtml(s.id)}</span>
                </div>
            </td>
            <td class="py-3.5 px-3 text-center text-[#A0A0A0]">${s.arrival}</td>
            <td class="py-3.5 px-3 text-center text-[#A0A0A0]">${s.burst}</td>
            <td class="py-3.5 px-3 text-center text-[#F5F5F5]">${s.start}</td>
            <td class="py-3.5 px-3 text-center font-semibold text-[#F5F5F5]">${s.finish}</td>
            <td class="py-3.5 px-3 text-center">
                <div class="inline-flex flex-col items-center gap-0.5 leading-tight">
                    <span class="text-sm font-bold text-[#FFD600]">${s.turnaround}</span>
                    <span class="text-[11px] text-[#A0A0A0] font-mono">TAT = CT - AT = ${s.finish} - ${s.arrival}</span>
                </div>
            </td>
            <td class="py-3.5 px-3 text-center">
                <div class="inline-flex flex-col items-center gap-0.5 leading-tight">
                    <span class="text-sm font-bold text-[#F5F5F5]">${s.waiting}</span>
                    <span class="text-[11px] text-[#A0A0A0] font-mono">WT = TAT - BT = ${s.turnaround} - ${s.burst}</span>
                </div>
            </td>
            <td class="py-3.5 px-3 text-center">
                <div class="inline-flex flex-col items-center gap-0.5 leading-tight">
                    <span class="text-xs font-semibold text-[#A0A0A0]">${s.response}</span>
                    <span class="text-[11px] text-[#6B7280] font-mono">Inicio - AT = ${s.start} - ${s.arrival}</span>
                </div>
            </td>
        </tr>
    `).join('');
}

function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    const borderClass = type === 'error'
        ? 'bg-[#1C1C1C] border-rose-500/70 text-[#F5F5F5]'
        : 'bg-[#141414] border-[#FFD600]/60 text-[#F5F5F5]';
    el.className = `${borderClass} border text-xs font-medium px-4 py-2.5 rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.65)] flex items-center gap-2 pointer-events-auto transition-opacity duration-300`;
    el.innerHTML = `<i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle-2'}" class="w-4 h-4 ${type === 'error' ? 'text-rose-400' : 'text-[#FFD600]'}"></i><span>${escHtml(msg)}</span>`;
    container.appendChild(el);
    if (typeof lucide !== 'undefined') lucide.createIcons();
    setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 300);
    }, 2500);
}
