/* Arranque de la aplicación */
window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    try {
        appMode = localStorage.getItem(MODE_KEY) === 'custom' ? 'custom' : 'demo';
    } catch (e) {}

    loadProcesses();
    updateModeUI();
    renderProcessList();
    renderRaceProcessChips();
    setSpeed(1);

    try {
        const saved = JSON.parse(localStorage.getItem(CFG_KEY));
        if (saved) {
            if (saved.config) {
                if (typeof saved.config.preemptive === 'boolean') config.preemptive = saved.config.preemptive;
                else if (typeof saved.config.sjfPreemptive === 'boolean') config.preemptive = saved.config.sjfPreemptive;
                if (saved.config.rpQuantum) config.rpQuantum = Math.min(20, Math.max(1, parseInt(saved.config.rpQuantum, 10) || 2));
                else if (saved.config.rrQuantum) config.rpQuantum = Math.min(20, Math.max(1, parseInt(saved.config.rrQuantum, 10) || 2));
            }
            activeAlgo = normalizeAlgo(saved.activeAlgo || 'FIFO');
        }
    } catch (e) {}

    selectAlgorithm(activeAlgo);
    switchMainTab('simulator');
    if (typeof lucide !== 'undefined') lucide.createIcons();
});
