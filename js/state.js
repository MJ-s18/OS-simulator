/* Constantes y estado global */
const STORAGE_KEY = 'os_scheduler_studio_v4_procs';
const CFG_KEY = 'os_scheduler_studio_v4_cfg';
const MODE_KEY = 'os_scheduler_studio_v4_mode';
const THEME_KEY = 'os_scheduler_studio_v4_theme';
const MAX_PROCS = 12;

let appMode = 'demo'; // 'demo' = ejemplos didácticos · 'custom' = datos propios
const procKey = () => STORAGE_KEY + '_' + appMode;

/* Paleta de alto contraste sobre fondo negro carbón (#0A0A0A) */
const PALETTE = [
    '#38BDF8', // Cyan eléctrico
    '#A855F7', // Púrpura neón
    '#10B981', // Esmeralda neón
    '#FF6B6B', // Coral intenso
    '#FB923C', // Naranja industrial
    '#F472B6', // Rosa neón
    '#2DD4BF', // Turquesa
    '#A3E635', // Lima eléctrico
    '#60A5FA', // Azul cielo
    '#E879F9', // Magenta
    '#F59E0B', // Ámbar brillante
    '#22D3EE'  // Cian claro
];

let processes = [];
let activeMainTab = 'simulator'; // 'simulator' | 'race' | 'compare' | 'guide'
let activeAlgo = 'FIFO';         // 'FIFO' | 'SJF' | 'RP'

let config = {
    preemptive: false, // Interruptor global: No Expropiativo vs Expropiativo
    rpQuantum: 2       // Quantum Q para RP (Round Robin), defecto: 2
};

/* Estado de Vista Individual (Modo Estudio) */
let simResult = null;
let currentTime = 0;
let isPlaying = false;
let playTimer = null;
let speedMultiplier = 1;
let terminalClearedAt = -1;

/* Estado de Vista Simultánea (Modo Carrera en Vivo) */
let raceResults = null;
let raceTime = 0;
let raceMaxTime = 0;
let racePlaying = false;
let raceTimer = null;

let compareChartInstance = null;
