import { AudioController } from './audio.js?v=21';
import { BeatNinjaBoard, VERSUS_WIDTH, VERSUS_HEIGHT } from './engine.js?v=20';
import { NetworkClient } from './network.js?v=20';
import { TRACKS, getTrackById } from './beatmaps.js?v=20';
import {
    DEFAULT_CUSTOM_MAP_OPTIONS,
    normalizeCustomMapOptions,
    parseBeatSaverZip,
    buildPlayableCustomTrack,
    formatDifficultyLabel,
    loadCustomMaps,
    saveCustomMap,
    deleteCustomMap,
    hydrateCustomMap,
    revokeCustomMapUrls
} from './beatsaber.js?v=20';

// ==================== DOM REFERENCES ====================
const soloView = document.getElementById('soloView');
const soloStageFrame = document.getElementById('soloStageFrame');
const soloCanvas = document.getElementById('soloCanvas');
const soloHud = document.getElementById('soloHud');
const soloLifeBar = document.getElementById('soloLifeBar');
const soloScoreEl = document.getElementById('soloScore');
const soloMultiplierEl = document.getElementById('soloMultiplier');
const soloPauseBtn = document.getElementById('soloPauseBtn');
const soloTrackBadge = document.getElementById('soloTrackBadge');
const soloSpeedBadge = document.getElementById('soloSpeedBadge');

const versusView = document.getElementById('versusView');
const localVersusCanvas = document.getElementById('localVersusCanvas');
const remoteVersusCanvas = document.getElementById('remoteVersusCanvas');
const versusTrackBadge = document.getElementById('versusTrackBadge');
const versusSpeedBadge = document.getElementById('versusSpeedBadge');
const versusRoomBadge = document.getElementById('versusRoomBadge');
const versusPing = document.getElementById('versusPing');
const scoreLeadBadge = document.getElementById('scoreLeadBadge');
const versusSettingsBtn = document.getElementById('versusSettingsBtn');
const sabotageFxLayer = document.getElementById('sabotageFxLayer');

const localPlayerNameHud = document.getElementById('localPlayerNameHud');
const localScoreEl = document.getElementById('localScore');
const localMultiplierEl = document.getElementById('localMultiplier');
const localLifeBar = document.getElementById('localLifeBar');
const localSabotageBar = document.getElementById('localSabotageBar');
const localBombsSentEl = document.getElementById('localBombsSent');

const remotePlayerNameHud = document.getElementById('remotePlayerNameHud');
const remoteScoreEl = document.getElementById('remoteScore');
const remoteMultiplierEl = document.getElementById('remoteMultiplier');
const remoteLifeBar = document.getElementById('remoteLifeBar');
const remoteSabotageBar = document.getElementById('remoteSabotageBar');
const remoteBombsSentEl = document.getElementById('remoteBombsSent');

const epilepsyOverlay = document.getElementById('epilepsyOverlay');
const epilepsyAcceptBtn = document.getElementById('epilepsyAcceptBtn');

const startMenu = document.getElementById('startMenu');
const startMenuCard = document.getElementById('startMenuCard');
const menuShowLightsBackdrop = document.getElementById('menuShowLightsBackdrop');
const menuShowLightsCanvas = document.getElementById('menuShowLightsCanvas');
const menuMorphShell = document.getElementById('menuMorphShell');
const menuLogoTrigger = document.getElementById('menuLogoTrigger');
const menuTitle = document.getElementById('menuTitle');
const menuVizBars = document.getElementById('menuVizBars');
const patchNotesWidget = document.getElementById('patchNotesWidget');
const patchNotesBtn = document.getElementById('patchNotesBtn');
const patchNotesPopup = document.getElementById('patchNotesPopup');
const patchNotesCloseBtn = document.getElementById('patchNotesCloseBtn');
const playerNameInput = document.getElementById('playerNameInput');
const soloModeBtn = document.getElementById('soloModeBtn');
const versusModeBtn = document.getElementById('versusModeBtn');

const soloSelectMenu = document.getElementById('soloSelectMenu');
const soloSelectBackBtn = document.getElementById('soloSelectBackBtn');
const soloSelectSettingsBtn = document.getElementById('soloSelectSettingsBtn');
const soloTrackList = document.getElementById('soloTrackList');
const customMapDropzone = document.getElementById('customMapDropzone');
const customZipInput = document.getElementById('customZipInput');
const customZipBrowseBtn = document.getElementById('customZipBrowseBtn');
const findBeatSaverBtn = document.getElementById('findBeatSaverBtn');
const customImportStatus = document.getElementById('customImportStatus');
const customMapOptionsModal = document.getElementById('customMapOptionsModal');
const customMapOptionsTitle = document.getElementById('customMapOptionsTitle');
const customMapOptionsSubtitle = document.getElementById('customMapOptionsSubtitle');
const customMapOptionsStats = document.getElementById('customMapOptionsStats');
const customMapOptionsCloseX = document.getElementById('customMapOptionsCloseX');
const customMapOptionsDoneBtn = document.getElementById('customMapOptionsDoneBtn');
const customMapLegacyHint = document.getElementById('customMapLegacyHint');
const customNoteDensitySlider = document.getElementById('customNoteDensitySlider');
const customNoteDensityValue = document.getElementById('customNoteDensityValue');
const customDiagonalSlider = document.getElementById('customDiagonalSlider');
const customDiagonalValue = document.getElementById('customDiagonalValue');
const customMapResetBtn = document.getElementById('customMapResetBtn');

const lobbyMenu = document.getElementById('lobbyMenu');
const lobbyBackBtn = document.getElementById('lobbyBackBtn');
const lobbyOnlineBadge = document.getElementById('lobbyOnlineBadge');
const modeQuickPlayBtn = document.getElementById('modeQuickPlayBtn');
const modeInfiniteBtn = document.getElementById('modeInfiniteBtn');
const quickMatchIdle = document.getElementById('quickMatchIdle');
const quickMatchSearching = document.getElementById('quickMatchSearching');
const quickMatchSearchingLabel = document.getElementById('quickMatchSearchingLabel');
const quickMatchBtn = document.getElementById('quickMatchBtn');
const cancelMatchBtn = document.getElementById('cancelMatchBtn');
const createRoomBtn = document.getElementById('createRoomBtn');
const joinCodeInput = document.getElementById('joinCodeInput');
const joinRoomBtn = document.getElementById('joinRoomBtn');
const lobbyError = document.getElementById('lobbyError');

const roomMenu = document.getElementById('roomMenu');
const leaveRoomBtn = document.getElementById('leaveRoomBtn');
const roomCodeDisplay = document.getElementById('roomCodeDisplay');
const copyInviteBtn = document.getElementById('copyInviteBtn');
const copyFeedback = document.getElementById('copyFeedback');
const roomModeThumb = document.getElementById('roomModeThumb');
const roomModeQuickBtn = document.getElementById('roomModeQuickBtn');
const roomModeInfiniteBtn = document.getElementById('roomModeInfiniteBtn');
const roomModeHint = document.getElementById('roomModeHint');
const slot1Name = document.getElementById('slot1Name');
const slot1Status = document.getElementById('slot1Status');
const slot2Name = document.getElementById('slot2Name');
const slot2Status = document.getElementById('slot2Status');
const readyToggleBtn = document.getElementById('readyToggleBtn');

const songVoteOverlay = document.getElementById('songVoteOverlay');
const voteTimerEl = document.getElementById('voteTimer');
const voteTimerBar = document.getElementById('voteTimerBar');
const voteCandidates = document.getElementById('voteCandidates');
const voteStatusLine = document.getElementById('voteStatusLine');

const voteResultOverlay = document.getElementById('voteResultOverlay');
const voteResultTitle = document.getElementById('voteResultTitle');
const voteResultArtist = document.getElementById('voteResultArtist');
const voteResultAccent = document.getElementById('voteResultAccent');
const voteResultBadges = document.getElementById('voteResultBadges');

const countdownOverlay = document.getElementById('countdownOverlay');
const countdownNumber = document.getElementById('countdownNumber');
const countdownTrackLabel = document.getElementById('countdownTrackLabel');

const pauseMenu = document.getElementById('pauseMenu');
const pauseTitle = document.getElementById('pauseTitle');
const resumeButton = document.getElementById('resumeButton');
const restartFromPauseButton = document.getElementById('restartFromPauseButton');
const exitToMenuButton = document.getElementById('exitToMenuButton');
const blockColorsRow = document.getElementById('blockColorsRow');
const blockColorsResetBtn = document.getElementById('blockColorsResetBtn');
const blockColorLeftInput = document.getElementById('blockColorLeftInput');
const blockColorRightInput = document.getElementById('blockColorRightInput');
const blockColorLeftSwatch = document.getElementById('blockColorLeftSwatch');
const blockColorRightSwatch = document.getElementById('blockColorRightSwatch');
const blockColorsHint = document.getElementById('blockColorsHint');
const sfxSwitch = document.getElementById('sfxSwitch');
const volumeSlider = document.getElementById('volumeSlider');

const soloGameOverMenu = document.getElementById('soloGameOverMenu');
const finalScoreEl = document.getElementById('finalScore');
const highScoreMenuEl = document.getElementById('highScoreMenu');
const soloRestartBtn = document.getElementById('soloRestartBtn');
const soloBackMenuBtn = document.getElementById('soloBackMenuBtn');

const versusResultMenu = document.getElementById('versusResultMenu');
const versusResultTitle = document.getElementById('versusResultTitle');
const versusResultSubtitle = document.getElementById('versusResultSubtitle');
const resultMyName = document.getElementById('resultMyName');
const resultMyScore = document.getElementById('resultMyScore');
const resultMyCombo = document.getElementById('resultMyCombo');
const resultMyBombs = document.getElementById('resultMyBombs');
const resultOppName = document.getElementById('resultOppName');
const resultOppScore = document.getElementById('resultOppScore');
const resultOppCombo = document.getElementById('resultOppCombo');
const resultOppBombs = document.getElementById('resultOppBombs');
const rematchStatusText = document.getElementById('rematchStatusText');
const rematchBtn = document.getElementById('rematchBtn');
const versusLeaveAfterBtn = document.getElementById('versusLeaveAfterBtn');

// ==================== STATE ====================
const audio = new AudioController(document.getElementById('backgroundMusic'));
const net = new NetworkClient();

let activeMode = 'menu'; // 'menu' | 'solo' | 'versus'
let currentScreen = 'start';
let epilepsyDismissed = false;
let trackHighScores = {};
try {
    trackHighScores = JSON.parse(localStorage.getItem('beatNinjaTrackHighScores') || '{}') || {};
} catch {
    trackHighScores = {};
}
let currentRoom = null;
let selectedVersusMode = 'quick'; // 'quick' (1 song, most points/KO) | 'infinite' (speed-boost loops)
let activeVersusMode = 'quick';
let myReady = false;
let currentSoloTrack = null;
let previewingTrackId = null;
let soloCountdownTimer = null;
let customMaps = [];
let customImportStatusTimer = null;
let editingCustomMapId = null;

function getCustomMapOptions(customMap) {
    const norm = normalizeCustomMapOptions(customMap?.customOptions || DEFAULT_CUSTOM_MAP_OPTIONS);
    return {
        noteDensity: norm.noteDensity,
        diagonalAnyPct: norm.diagonalAnyPct ?? DEFAULT_CUSTOM_MAP_OPTIONS.diagonalAnyPct
    };
}

function isCustomMapCustomized(customMap) {
    const opts = getCustomMapOptions(customMap);
    return (
        opts.noteDensity !== DEFAULT_CUSTOM_MAP_OPTIONS.noteDensity ||
        opts.diagonalAnyPct !== DEFAULT_CUSTOM_MAP_OPTIONS.diagonalAnyPct
    );
}

function formatNoteDensityLabel(pct) {
    if (pct <= 40) return `${pct}% · Chill`;
    if (pct < 90) return `${pct}% · Fewer`;
    if (pct <= 110) return `${pct}% · Default`;
    if (pct < 160) return `${pct}% · Dense`;
    return `${pct}% · Intense`;
}

function formatDiagonalLabel(pct) {
    if (pct <= 0) return 'All Single-Dir';
    if (pct >= 100) return 'All Any-Way';
    return `${pct}% Any-Way`;
}

function getEditingCustomMap() {
    if (!editingCustomMapId) return null;
    return customMaps.find(m => m.id === editingCustomMapId) || null;
}

function renderCustomMapOptionsModal() {
    const customMap = getEditingCustomMap();
    if (!customMap || !customMapOptionsModal) return;

    const opts = getCustomMapOptions(customMap);
    const activeDiff = customMap.difficulties.find(d => d.key === customMap.selectedDifficultyKey) || customMap.difficulties[0];
    const playable = buildPlayableCustomTrack(customMap, null, opts);
    const hasRawNotes = Array.isArray(activeDiff?.rawNotes) && activeDiff.rawNotes.length > 0;

    if (customMapOptionsTitle) {
        customMapOptionsTitle.textContent = customMap.title;
    }
    if (customMapOptionsSubtitle) {
        const diffLabel = formatDifficultyLabel(activeDiff?.difficulty || 'Expert');
        customMapOptionsSubtitle.textContent = `${customMap.artist} · ${diffLabel}`;
    }
    if (customMapOptionsStats) {
        const notesLabel = playable.noteCount === 1 ? 'Note' : 'Notes';
        const oneUpsLabel = playable.heartCount === 1 ? '1-Up' : '1-Ups';
        const bombsLabel = playable.bombCount === 1 ? 'Bomb' : 'Bombs';
        customMapOptionsStats.textContent =
            `${customMap.bpm} BPM - ${playable.noteCount} ${notesLabel} - ${playable.heartCount} ${oneUpsLabel} - ${playable.bombCount} ${bombsLabel}`;
    }
    if (customNoteDensitySlider) {
        customNoteDensitySlider.value = String(opts.noteDensity);
    }
    if (customNoteDensityValue) {
        customNoteDensityValue.textContent = formatNoteDensityLabel(opts.noteDensity);
    }
    if (customDiagonalSlider) {
        customDiagonalSlider.value = String(opts.diagonalAnyPct);
    }
    if (customDiagonalValue) {
        customDiagonalValue.textContent = formatDiagonalLabel(opts.diagonalAnyPct);
    }
    if (customMapLegacyHint) {
        customMapLegacyHint.classList.toggle('hidden', hasRawNotes || opts.noteDensity <= 100);
    }
    if (customMapResetBtn) {
        const customized = isCustomMapCustomized(customMap);
        customMapResetBtn.disabled = !customized;
        customMapResetBtn.classList.toggle('opacity-45', !customized);
        customMapResetBtn.classList.toggle('cursor-not-allowed', !customized);
    }
}

function openCustomMapOptionsModal(customMap) {
    if (!customMap || !customMapOptionsModal) return;
    editingCustomMapId = customMap.id;
    renderCustomMapOptionsModal();
    openModalFade(customMapOptionsModal, true);
}

function closeCustomMapOptionsModal() {
    if (!customMapOptionsModal || customMapOptionsModal.classList.contains('hidden') || customMapOptionsModal.classList.contains('modal-fade-out')) return;
    const customMap = getEditingCustomMap();
    if (customMap) {
        saveCustomMap(customMap);
    }
    editingCustomMapId = null;
    closeModalFade(customMapOptionsModal, { removeFlex: false });
}
let pendingRoomFromUrl = new URLSearchParams(window.location.search).get('room');
let stateSyncTimer = null;
let lastFrameTime = performance.now();

// Vote UI state
let voteCountdownInterval = null;
let voteEndTime = 0;
let myVoteId = null;

function generateRandomNinjaName() {
    return `Ninja-${Math.floor(100 + Math.random() * 900)}`;
}

function getTrackHighScore(trackId) {
    return Number(trackHighScores[trackId] || 0);
}

function saveTrackHighScore(trackId, score) {
    if (!trackId) return 0;
    const prev = getTrackHighScore(trackId);
    if (score > prev) {
        trackHighScores[trackId] = score;
        localStorage.setItem('beatNinjaTrackHighScores', JSON.stringify(trackHighScores));
        return score;
    }
    return prev;
}

// Load custom player name if user set one, otherwise generate a fresh random Ninja-XXX
localStorage.removeItem('beatNinjaPlayerName');
const customSavedName = localStorage.getItem('beatNinjaCustomName');
const generatedDefaultName = generateRandomNinjaName();
playerNameInput.value = customSavedName || generatedDefaultName;

volumeSlider.value = Math.round(audio.volume * 100);
sfxSwitch.checked = audio.sfxEnabled;

// ==================== HELPERS ====================
function getPlayerName() {
    const val = playerNameInput.value.trim().slice(0, 16);
    return val || generatedDefaultName;
}

function updateLifeSegments(container, lives, activeColorClass = 'bg-blue-500') {
    const segments = container.querySelectorAll('.life-segment');
    segments.forEach((seg, idx) => {
        seg.classList.remove('bg-blue-500', 'bg-red-500', 'bg-blue-500', 'bg-red-500', 'bg-gray-600');
        seg.classList.add(idx < lives ? activeColorClass : 'bg-gray-600');
    });
}

function updateMultiplierElement(el, mult) {
    el.textContent = `x${mult}`;
    if (mult > 1) {
        el.classList.remove('text-gray-500');
        el.classList.add('text-yellow-400');
    } else {
        el.classList.remove('text-yellow-400');
        el.classList.add('text-gray-500');
    }
}

function updateScoreLead() {
    if (activeMode !== 'versus') return;
    const diff = localBoard.score - remoteBoard.score;
    scoreLeadBadge.classList.remove('text-blue-300', 'text-red-300', 'text-gray-300');
    if (diff > 0) {
        scoreLeadBadge.textContent = `+${diff} LEAD`;
        scoreLeadBadge.classList.add('text-blue-300');
    } else if (diff < 0) {
        scoreLeadBadge.textContent = `${diff} BEHIND`;
        scoreLeadBadge.classList.add('text-red-300');
    } else {
        scoreLeadBadge.textContent = 'TIED';
        scoreLeadBadge.classList.add('text-gray-300');
    }
}

function spawnSabotageProjectile(direction, count = 1) {
    const orb = document.createElement('div');
    orb.className = `absolute top-1/2 px-3 py-1.5 rounded-full font-extrabold text-xs sm:text-sm shadow-lg flex items-center gap-1 ${
        direction === 'right'
            ? 'bg-gradient-to-r from-blue-500 to-amber-400 text-slate-950 sabotage-fly-right'
            : 'bg-gradient-to-r from-red-500 to-orange-400 text-white sabotage-fly-left'
    }`;
    orb.textContent = count > 1 ? `⚡💣 x${count}` : '⚡💣';
    sabotageFxLayer.appendChild(orb);
    setTimeout(() => orb.remove(), 700);
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function difficultyBadgeClass(diff) {
    return {
        Chill: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        Easy: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        Normal: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
        Medium: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
        Hard: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
        Expert: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
        'Expert+': 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
    }[diff] || 'bg-gray-700 text-gray-300';
}

function characteristicBadgeClass(charName) {
    if (charName === 'OneSaber') {
        return 'bg-blue-500/20 text-blue-300 border border-blue-500/30';
    }
    if (charName === 'NoArrows') {
        return 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
    }
    return 'bg-amber-500/15 text-amber-300 border border-amber-500/30';
}

function showCustomImportStatus(message, tone = 'info', autoHideMs = 5500) {
    if (!customImportStatus) return;
    if (customImportStatusTimer) {
        clearTimeout(customImportStatusTimer);
        customImportStatusTimer = null;
    }
    customImportStatus.textContent = message;
    customImportStatus.classList.remove('hidden', 'text-blue-300', 'text-emerald-300', 'text-rose-300');
    if (tone === 'success') {
        customImportStatus.classList.add('text-emerald-300');
    } else if (tone === 'error') {
        customImportStatus.classList.add('text-rose-300');
    } else {
        customImportStatus.classList.add('text-blue-300');
    }
    if (autoHideMs > 0) {
        customImportStatusTimer = setTimeout(() => {
            customImportStatus.classList.add('hidden');
        }, autoHideMs);
    }
}

async function handleBeatSaverZipFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => f && f.name.toLowerCase().endsWith('.zip'));
    if (files.length === 0) {
        showCustomImportStatus('Please select a BeatSaver .zip file.', 'error');
        return;
    }

    let importedCount = 0;
    let lastImported = null;
    const errors = [];

    for (const file of files) {
        showCustomImportStatus(`Importing "${file.name}"...`, 'info', 0);
        try {
            const record = await parseBeatSaverZip(file);
            await saveCustomMap(record);
            const hydrated = hydrateCustomMap(record);
            customMaps.unshift(hydrated);
            importedCount += 1;
            lastImported = hydrated;
        } catch (err) {
            errors.push(`${file.name}: ${err?.message || 'Could not parse map'}`);
        }
    }

    buildSoloTrackList();

    if (importedCount > 0 && errors.length === 0) {
        if (importedCount === 1 && lastImported) {
            const diffCount = lastImported.difficulties.length;
            const charLabel = lastImported.difficulties[0]?.characteristic || 'Custom';
            showCustomImportStatus(
                `Imported "${lastImported.title}" (${diffCount} ${charLabel} ${diffCount === 1 ? 'chart' : 'charts'}) — ready to play!`,
                'success',
                6000
            );
        } else {
            showCustomImportStatus(`Imported ${importedCount} BeatSaver custom maps!`, 'success', 6000);
        }
    } else if (importedCount > 0 && errors.length > 0) {
        showCustomImportStatus(`Imported ${importedCount} map(s), failed ${errors.length}: ${errors[0]}`, 'error', 7000);
    } else {
        showCustomImportStatus(errors[0] || 'Failed to import BeatSaver .zip.', 'error', 7000);
    }
}

// ==================== SCREEN MANAGEMENT ====================
function clearSoloCountdown() {
    if (soloCountdownTimer) {
        clearInterval(soloCountdownTimer);
        soloCountdownTimer = null;
    }
}

function syncBmcWidgetVisibility() {
    const shouldShow = currentScreen === 'start' && epilepsyDismissed;
    document.body.classList.toggle('bmc-visible', shouldShow);
    if (!shouldShow) {
        const bmcIframe = document.getElementById('bmc-iframe');
        const bmcOverlay = bmcIframe?.parentElement;
        if (bmcOverlay && bmcOverlay.style.width === '100%') {
            bmcOverlay.click();
        }
    }
    if (patchNotesWidget) {
        patchNotesWidget.classList.remove('hidden');
        patchNotesWidget.classList.toggle('corner-btn-hidden', !shouldShow);
    }
    if (!shouldShow && patchNotesPopup) {
        patchNotesPopup.classList.add('hidden');
        if (patchNotesBtn) patchNotesBtn.setAttribute('aria-expanded', 'false');
    }
}

const MENU_OVERLAYS = {
    start: startMenu,
    soloSelect: soloSelectMenu,
    lobby: lobbyMenu,
    room: roomMenu
};

let menuTransitionToken = 0;
let menuTransitionTimers = [];
let isMenuMorphing = false;

function clearMenuTransitionState() {
    menuTransitionToken += 1;
    for (const id of menuTransitionTimers) clearTimeout(id);
    menuTransitionTimers = [];
    isMenuMorphing = false;

    if (menuMorphShell) {
        menuMorphShell.classList.add('hidden');
        menuMorphShell.style.transition = '';
        menuMorphShell.style.boxShadow = '';
        menuMorphShell.style.borderRadius = '';
        menuMorphShell.style.backgroundColor = '';
        menuMorphShell.style.borderColor = '';
    }
    if (soloStageFrame) {
        soloStageFrame.classList.remove('solo-stage-fade-out');
        soloStageFrame.style.visibility = '';
    }
    if (versusView) {
        versusView.classList.remove('solo-stage-fade-out');
        versusView.style.visibility = '';
    }
    if (soloHud) {
        soloHud.classList.remove('solo-hud-fade-in');
    }
    for (const modal of [pauseMenu, customMapOptionsModal, soloGameOverMenu, versusResultMenu, songVoteOverlay, voteResultOverlay, countdownOverlay]) {
        if (!modal) continue;
        cancelModalFadeTimer(modal);
        modal.classList.remove('modal-fade-in', 'modal-fade-out');
        modal.style.backgroundColor = '';
        modal.style.transition = '';
        modal.style.pointerEvents = '';
        modal.style.visibility = '';
        modal.style.zIndex = '';
        const card = modal.querySelector('.menu-card');
        if (card) {
            card.classList.remove('menu-content-hidden', 'menu-content-fade-out', 'menu-content-fade-in');
        }
    }
    for (const overlay of Object.values(MENU_OVERLAYS)) {
        if (!overlay) continue;
        overlay.style.visibility = '';
        overlay.style.pointerEvents = '';
        const card = overlay.querySelector('.menu-card');
        if (card) {
            card.classList.remove('menu-content-hidden', 'menu-content-fade-out', 'menu-content-fade-in');
        }
    }
}

const modalFadeTimers = new WeakMap();

function cancelModalFadeTimer(overlay) {
    if (!overlay) return;
    const timer = modalFadeTimers.get(overlay);
    if (timer) {
        clearTimeout(timer);
        modalFadeTimers.delete(overlay);
    }
}

function openModalFade(overlay, useFlex = true) {
    if (!overlay) return;
    cancelModalFadeTimer(overlay);
    overlay.style.backgroundColor = '';
    overlay.style.transition = '';
    overlay.style.pointerEvents = '';
    overlay.style.zIndex = '';
    overlay.classList.remove('hidden', 'modal-fade-in', 'modal-fade-out');
    if (useFlex) overlay.classList.add('flex');
    const card = overlay.querySelector('.menu-card');
    if (card) {
        card.classList.remove('menu-content-hidden', 'menu-content-fade-out', 'menu-content-fade-in');
    }
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion) {
        void overlay.offsetWidth;
        overlay.classList.add('modal-fade-in');
    }
}

function closeModalFade(overlay, { removeFlex = false, onComplete = null, durationMs = 220 } = {}) {
    if (!overlay || overlay.classList.contains('hidden') || overlay.classList.contains('modal-fade-out')) return;
    cancelModalFadeTimer(overlay);
    const finish = () => {
        modalFadeTimers.delete(overlay);
        overlay.classList.add('hidden');
        overlay.classList.remove('modal-fade-in', 'modal-fade-out');
        if (removeFlex) overlay.classList.remove('flex');
        if (typeof onComplete === 'function') onComplete();
    };
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
        finish();
        return;
    }
    overlay.classList.remove('modal-fade-in', 'modal-fade-out');
    void overlay.offsetWidth;
    overlay.classList.add('modal-fade-out');
    const timer = setTimeout(finish, durationMs);
    modalFadeTimers.set(overlay, timer);
}

function fadeOutOverlay(overlay, durationMs = 220) {
    if (!overlay || overlay.classList.contains('hidden')) return;
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
        overlay.classList.add('hidden');
        overlay.classList.remove('modal-fade-in', 'modal-fade-out');
        overlay.style.zIndex = '';
        return;
    }
    overlay.classList.remove('modal-fade-in', 'modal-fade-out');
    overlay.style.zIndex = '42';
    void overlay.offsetWidth;
    overlay.classList.add('modal-fade-out');
    const timer = setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.classList.remove('modal-fade-out');
        overlay.style.zIndex = '';
    }, durationMs);
    menuTransitionTimers.push(timer);
}

function morphSoloModalToStartMenu(modalOverlay) {
    const modalCard = modalOverlay ? modalOverlay.querySelector('.menu-card') : null;
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canMorph = Boolean(
        !prefersReducedMotion &&
        menuMorphShell &&
        modalOverlay &&
        modalCard &&
        startMenuCard &&
        !modalOverlay.classList.contains('hidden')
    );

    clearSoloCountdown();
    soloBoard.stop('idle');
    audio.pauseMusic();

    if (currentScreen !== 'room' && roomModeThumb) {
        delete roomModeThumb.dataset.positioned;
    }
    if (!canMorph) {
        showScreen('start');
        return;
    }

    clearMenuTransitionState();
    const token = menuTransitionToken;
    isMenuMorphing = true;
    currentScreen = 'start';
    activeMode = 'menu';

    if (epilepsyDismissed) {
        audio.startMenuMusic();
    }

    // Step 1: Fade out the modal's inner contents, backdrop scrim, and Solo highway simultaneously
    modalOverlay.style.pointerEvents = 'none';
    modalOverlay.style.transition = 'background-color 0.16s ease-out';
    modalOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0)';
    modalCard.classList.add('menu-content-fade-out');
    if (soloStageFrame) {
        soloStageFrame.classList.add('solo-stage-fade-out');
    }

    const t1 = setTimeout(() => {
        if (token !== menuTransitionToken) return;

        const fromRect = modalCard.getBoundingClientRect();
        const fromShadow = getComputedStyle(modalCard).boxShadow;

        menuMorphShell.style.transition = 'none';
        menuMorphShell.style.left = `${fromRect.left}px`;
        menuMorphShell.style.top = `${fromRect.top}px`;
        menuMorphShell.style.width = `${fromRect.width}px`;
        menuMorphShell.style.height = `${fromRect.height}px`;
        menuMorphShell.style.borderRadius = '';
        menuMorphShell.style.backgroundColor = '';
        menuMorphShell.style.borderColor = '';
        menuMorphShell.style.boxShadow = fromShadow;
        menuMorphShell.classList.remove('hidden');

        // Hide modal & Solo stage cleanly (keep flex centering on soloGameOverMenu)
        modalOverlay.classList.add('hidden');
        if (modalOverlay === pauseMenu) modalOverlay.classList.remove('flex');
        modalOverlay.classList.remove('modal-fade-in', 'modal-fade-out');
        modalOverlay.style.backgroundColor = '';
        modalOverlay.style.transition = '';
        modalOverlay.style.pointerEvents = '';
        modalCard.classList.remove('menu-content-fade-out');

        if (soloStageFrame) {
            soloStageFrame.classList.add('hidden');
            soloStageFrame.classList.remove('solo-stage-fade-out');
        }
        soloHud.classList.add('hidden');
        countdownOverlay.classList.add('hidden');

        // Measure Start Menu card off-screen
        startMenu.style.visibility = 'hidden';
        startMenu.style.pointerEvents = 'none';
        startMenu.classList.remove('hidden');
        const toRect = startMenuCard.getBoundingClientRect();
        startMenu.classList.add('hidden');
        startMenu.style.visibility = '';
        startMenu.style.pointerEvents = '';

        // Step 2: Morph card from Pause/Game Over bounds into Start Menu card bounds
        void menuMorphShell.offsetWidth;
        menuMorphShell.style.transition = '';
        menuMorphShell.style.left = `${toRect.left}px`;
        menuMorphShell.style.top = `${toRect.top}px`;
        menuMorphShell.style.width = `${toRect.width}px`;
        menuMorphShell.style.height = `${toRect.height}px`;
        menuMorphShell.style.boxShadow = '';

        const t2 = setTimeout(() => {
            if (token !== menuTransitionToken) return;

            // Step 3: Reveal Start Menu and fade its contents in
            startMenuCard.classList.add('menu-content-hidden');
            startMenu.classList.remove('hidden');
            menuMorphShell.classList.add('hidden');

            syncBmcWidgetVisibility();

            void startMenuCard.offsetWidth;
            startMenuCard.classList.remove('menu-content-hidden');
            startMenuCard.classList.add('menu-content-fade-in');

            const t3 = setTimeout(() => {
                if (token !== menuTransitionToken) return;
                startMenuCard.classList.remove('menu-content-fade-in');
                isMenuMorphing = false;
            }, 190);
            menuTransitionTimers.push(t3);
        }, 285);
        menuTransitionTimers.push(t2);
    }, 145);
    menuTransitionTimers.push(t1);
}

/**
 * Morphs a Versus modal card (Victory/Defeat or Match Settings/Forfeit) smoothly back
 * to the Online Versus lobby card, fading out the split-screen arena into the show lights.
 */
function morphVersusModalToLobby(modalOverlay) {
    const modalCard = modalOverlay ? modalOverlay.querySelector('.menu-card') : null;
    const lobbyCard = getMenuCardForScreen('lobby');
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canMorph = Boolean(
        !prefersReducedMotion &&
        menuMorphShell &&
        modalOverlay &&
        modalCard &&
        lobbyCard &&
        !modalOverlay.classList.contains('hidden')
    );

    stopStateSync();
    stopVoteCountdown();
    localBoard.stop('ended');
    remoteBoard.stop('ended');
    audio.pauseMusic();
    audio.startMenuMusic();

    if (currentScreen !== 'room' && roomModeThumb) {
        delete roomModeThumb.dataset.positioned;
    }
    if (!canMorph) {
        showScreen('lobby');
        return;
    }

    clearMenuTransitionState();
    const token = menuTransitionToken;
    isMenuMorphing = true;
    currentScreen = 'lobby';
    activeMode = 'menu';

    // Reveal the show-lights backdrop behind the fading Versus arena
    if (menuShowLightsBackdrop) menuShowLightsBackdrop.classList.remove('hidden');
    soloView.classList.remove('hidden');
    if (soloStageFrame) soloStageFrame.classList.add('hidden');

    // Step 1: Fade out modal contents, dark modal backdrop, and Versus arena
    modalOverlay.style.pointerEvents = 'none';
    modalOverlay.style.transition = 'background-color 0.16s ease-out';
    modalOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0)';
    modalCard.classList.add('menu-content-fade-out');
    versusView.classList.add('solo-stage-fade-out');

    const t1 = setTimeout(() => {
        if (token !== menuTransitionToken) return;

        const fromRect = modalCard.getBoundingClientRect();
        const fromShadow = getComputedStyle(modalCard).boxShadow;

        menuMorphShell.style.transition = 'none';
        menuMorphShell.style.left = `${fromRect.left}px`;
        menuMorphShell.style.top = `${fromRect.top}px`;
        menuMorphShell.style.width = `${fromRect.width}px`;
        menuMorphShell.style.height = `${fromRect.height}px`;
        menuMorphShell.style.borderRadius = '';
        menuMorphShell.style.backgroundColor = '';
        menuMorphShell.style.borderColor = '';
        menuMorphShell.style.boxShadow = fromShadow;
        menuMorphShell.classList.remove('hidden');

        // Hide modal and Versus arena cleanly (keep flex centering on versusResultMenu)
        modalOverlay.classList.add('hidden');
        if (modalOverlay === pauseMenu) modalOverlay.classList.remove('flex');
        modalOverlay.classList.remove('modal-fade-in', 'modal-fade-out');
        modalOverlay.style.backgroundColor = '';
        modalOverlay.style.transition = '';
        modalOverlay.style.pointerEvents = '';
        modalCard.classList.remove('menu-content-fade-out');

        versusView.classList.add('hidden');
        versusView.classList.remove('solo-stage-fade-out');
        songVoteOverlay.classList.add('hidden');
        voteResultOverlay.classList.add('hidden');
        countdownOverlay.classList.add('hidden');

        // Measure Lobby card off-screen
        lobbyMenu.style.visibility = 'hidden';
        lobbyMenu.style.pointerEvents = 'none';
        lobbyMenu.classList.remove('hidden');
        const toRect = lobbyCard.getBoundingClientRect();
        lobbyMenu.classList.add('hidden');
        lobbyMenu.style.visibility = '';
        lobbyMenu.style.pointerEvents = '';

        // Step 2: Morph shell smoothly into the Online Versus Lobby card
        void menuMorphShell.offsetWidth;
        menuMorphShell.style.transition = '';
        menuMorphShell.style.left = `${toRect.left}px`;
        menuMorphShell.style.top = `${toRect.top}px`;
        menuMorphShell.style.width = `${toRect.width}px`;
        menuMorphShell.style.height = `${toRect.height}px`;
        menuMorphShell.style.boxShadow = '';

        const t2 = setTimeout(() => {
            if (token !== menuTransitionToken) return;

            // Step 3: Reveal Lobby and fade its contents in
            lobbyCard.classList.add('menu-content-hidden');
            lobbyMenu.classList.remove('hidden');
            menuMorphShell.classList.add('hidden');

            syncBmcWidgetVisibility();

            void lobbyCard.offsetWidth;
            lobbyCard.classList.remove('menu-content-hidden');
            lobbyCard.classList.add('menu-content-fade-in');

            const t3 = setTimeout(() => {
                if (token !== menuTransitionToken) return;
                lobbyCard.classList.remove('menu-content-fade-in');
                isMenuMorphing = false;
            }, 190);
            menuTransitionTimers.push(t3);
        }, 285);
        menuTransitionTimers.push(t2);
    }, 145);
    menuTransitionTimers.push(t1);
}

/**
 * Morphs between two Versus modal cards on top of the active Versus arena
 * (e.g. Song Vote -> Song Choice Result, or Victory/Defeat -> Rematch Song Vote).
 */
function morphVersusOverlay(fromOverlay, toOverlay, fadeOutMs = 110, morphMs = 240, onBeforeMeasure = null) {
    const fromCard = fromOverlay ? fromOverlay.querySelector('.menu-card') : null;
    const toCard = toOverlay ? toOverlay.querySelector('.menu-card') : null;
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !menuMorphShell || !fromOverlay || !toOverlay || !fromCard || !toCard || fromOverlay.classList.contains('hidden')) {
        if (onBeforeMeasure) onBeforeMeasure();
        if (fromOverlay) fromOverlay.classList.add('hidden');
        openModalFade(toOverlay, false);
        return;
    }

    clearMenuTransitionState();
    const token = menuTransitionToken;
    isMenuMorphing = true;

    fromOverlay.style.pointerEvents = 'none';
    fromCard.classList.add('menu-content-fade-out');

    const t1 = setTimeout(() => {
        if (token !== menuTransitionToken) return;

        const fromRect = fromCard.getBoundingClientRect();
        const fromShadow = getComputedStyle(fromCard).boxShadow;

        if (onBeforeMeasure) onBeforeMeasure();

        menuMorphShell.style.transition = 'none';
        menuMorphShell.style.left = `${fromRect.left}px`;
        menuMorphShell.style.top = `${fromRect.top}px`;
        menuMorphShell.style.width = `${fromRect.width}px`;
        menuMorphShell.style.height = `${fromRect.height}px`;
        menuMorphShell.style.borderRadius = '';
        menuMorphShell.style.backgroundColor = '';
        menuMorphShell.style.borderColor = '';
        menuMorphShell.style.boxShadow = fromShadow;
        menuMorphShell.classList.remove('hidden');

        // Keep dark backdrop continuous by showing toOverlay with its card hidden while morphing
        toOverlay.classList.remove('hidden', 'modal-fade-in');
        toCard.style.visibility = 'hidden';
        const toRect = toCard.getBoundingClientRect();

        fromOverlay.classList.add('hidden');
        fromOverlay.classList.remove('modal-fade-in');
        fromOverlay.style.pointerEvents = '';
        fromCard.classList.remove('menu-content-fade-out');

        void menuMorphShell.offsetWidth;
        menuMorphShell.style.transition = `left ${morphMs}ms cubic-bezier(0.22, 1, 0.36, 1), top ${morphMs}ms cubic-bezier(0.22, 1, 0.36, 1), width ${morphMs}ms cubic-bezier(0.22, 1, 0.36, 1), height ${morphMs}ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow ${morphMs}ms ease`;
        menuMorphShell.style.left = `${toRect.left}px`;
        menuMorphShell.style.top = `${toRect.top}px`;
        menuMorphShell.style.width = `${toRect.width}px`;
        menuMorphShell.style.height = `${toRect.height}px`;
        menuMorphShell.style.boxShadow = '';

        const t2 = setTimeout(() => {
            if (token !== menuTransitionToken) return;

            toCard.style.visibility = '';
            toCard.classList.add('menu-content-hidden');
            menuMorphShell.classList.add('hidden');
            menuMorphShell.style.transition = '';

            void toCard.offsetWidth;
            toCard.classList.remove('menu-content-hidden');
            toCard.classList.add('menu-content-fade-in');

            const t3 = setTimeout(() => {
                if (token !== menuTransitionToken) return;
                toCard.classList.remove('menu-content-fade-in');
                isMenuMorphing = false;
            }, 180);
            menuTransitionTimers.push(t3);
        }, morphMs + 10);
        menuTransitionTimers.push(t2);
    }, fadeOutMs);
    menuTransitionTimers.push(t1);
}

/**
 * Transitions from Lobby or Private Room when an opponent is found:
 * 1) Fades out menu contents
 * 2) Expands the menu box smoothly to fill the entire screen
 * 3) Reveals the Versus arena underneath and fades in the Song Vote box
 */
function transitionMenuToVersusVote(room, candidates, durationSec) {
    const sourceOverlay = !roomMenu.classList.contains('hidden')
        ? roomMenu
        : (!lobbyMenu.classList.contains('hidden') ? lobbyMenu : (!startMenu.classList.contains('hidden') ? startMenu : null));
    const sourceCard = sourceOverlay ? sourceOverlay.querySelector('.menu-card') : null;
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Pre-populate song vote UI & start server-synced countdown immediately
    myVoteId = null;
    renderVoteScreen(candidates, null, false);
    startVoteCountdown(durationSec);

    // Rematch flow: morph directly from Victory/Defeat modal card -> Song Vote card
    if (!versusResultMenu.classList.contains('hidden')) {
        morphVersusOverlay(versusResultMenu, songVoteOverlay, 120, 260, () => {
            prepareVersusArena(room, null, true);
            voteResultOverlay.classList.add('hidden');
            countdownOverlay.classList.add('hidden');
        });
        return;
    }

    if (prefersReducedMotion || !menuMorphShell || !sourceOverlay || !sourceCard) {
        prepareVersusArena(room);
        versusResultMenu.classList.add('hidden');
        voteResultOverlay.classList.add('hidden');
        countdownOverlay.classList.add('hidden');
        openModalFade(songVoteOverlay, false);
        return;
    }

    clearMenuTransitionState();
    const token = menuTransitionToken;
    isMenuMorphing = true;
    currentScreen = 'versus';
    activeMode = 'versus';

    if (patchNotesPopup) patchNotesPopup.classList.add('hidden');
    syncBmcWidgetVisibility();

    // Step 1: Fade out Lobby / Room menu card contents
    sourceOverlay.style.pointerEvents = 'none';
    sourceCard.classList.add('menu-content-fade-out');

    const t1 = setTimeout(() => {
        if (token !== menuTransitionToken) return;

        const fromRect = sourceCard.getBoundingClientRect();
        const fromShadow = getComputedStyle(sourceCard).boxShadow;

        menuMorphShell.style.transition = 'none';
        menuMorphShell.style.left = `${fromRect.left}px`;
        menuMorphShell.style.top = `${fromRect.top}px`;
        menuMorphShell.style.width = `${fromRect.width}px`;
        menuMorphShell.style.height = `${fromRect.height}px`;
        menuMorphShell.style.borderRadius = '';
        menuMorphShell.style.backgroundColor = '';
        menuMorphShell.style.borderColor = '';
        menuMorphShell.style.boxShadow = fromShadow;
        menuMorphShell.classList.remove('hidden');

        // Hide old menu overlay
        sourceOverlay.classList.add('hidden');
        sourceOverlay.style.pointerEvents = '';
        sourceCard.classList.remove('menu-content-fade-out');

        // Step 2: Expand menu box smoothly to fill the entire screen
        void menuMorphShell.offsetWidth;
        menuMorphShell.style.transition = '';
        menuMorphShell.style.left = '0px';
        menuMorphShell.style.top = '0px';
        menuMorphShell.style.width = `${window.innerWidth}px`;
        menuMorphShell.style.height = `${window.innerHeight}px`;
        menuMorphShell.style.borderRadius = '0px';
        menuMorphShell.style.backgroundColor = '#020617';
        menuMorphShell.style.borderColor = 'transparent';
        menuMorphShell.style.boxShadow = 'none';

        const t2 = setTimeout(() => {
            if (token !== menuTransitionToken) return;

            // Step 3: Reveal Versus arena & fade in Song Vote box
            prepareVersusArena(room, null, true);
            versusResultMenu.classList.add('hidden');
            voteResultOverlay.classList.add('hidden');
            countdownOverlay.classList.add('hidden');

            menuMorphShell.classList.add('hidden');
            menuMorphShell.style.borderRadius = '';
            menuMorphShell.style.backgroundColor = '';
            menuMorphShell.style.borderColor = '';
            menuMorphShell.style.boxShadow = '';
            isMenuMorphing = false;

            openModalFade(songVoteOverlay, false);
        }, 290);
        menuTransitionTimers.push(t2);
    }, 135);
    menuTransitionTimers.push(t1);
}

function getMenuCardForScreen(screenName) {
    const overlay = MENU_OVERLAYS[screenName];
    return overlay ? overlay.querySelector('.menu-card') : null;
}

function applyScreenImmediate(screen) {
    startMenu.classList.add('hidden');
    soloSelectMenu.classList.add('hidden');
    lobbyMenu.classList.add('hidden');
    roomMenu.classList.add('hidden');
    songVoteOverlay.classList.add('hidden');
    voteResultOverlay.classList.add('hidden');
    soloGameOverMenu.classList.add('hidden');
    versusResultMenu.classList.add('hidden');
    pauseMenu.classList.add('hidden');
    pauseMenu.classList.remove('flex');
    if (customMapOptionsModal) {
        customMapOptionsModal.classList.add('hidden');
    }
    editingCustomMapId = null;
    if (patchNotesPopup) {
        patchNotesPopup.classList.add('hidden');
    }
    if (patchNotesBtn) {
        patchNotesBtn.setAttribute('aria-expanded', 'false');
    }
    if (menuShowLightsBackdrop) {
        menuShowLightsBackdrop.classList.toggle('hidden', screen === 'versus');
    }
    syncBmcWidgetVisibility();
    countdownOverlay.classList.add('hidden');

    if (screen === 'start') {
        soloView.classList.remove('hidden');
        if (soloStageFrame) soloStageFrame.classList.add('hidden');
        versusView.classList.add('hidden');
        soloHud.classList.add('hidden');
        startMenu.classList.remove('hidden');
        activeMode = 'menu';
        if (epilepsyDismissed) {
            audio.startMenuMusic();
        }
    } else if (screen === 'soloSelect') {
        soloView.classList.remove('hidden');
        if (soloStageFrame) soloStageFrame.classList.add('hidden');
        versusView.classList.add('hidden');
        soloHud.classList.add('hidden');
        soloSelectMenu.classList.remove('hidden');
        activeMode = 'menu';
    } else if (screen === 'lobby') {
        soloView.classList.remove('hidden');
        if (soloStageFrame) soloStageFrame.classList.add('hidden');
        versusView.classList.add('hidden');
        soloHud.classList.add('hidden');
        lobbyMenu.classList.remove('hidden');
        activeMode = 'menu';
    } else if (screen === 'room') {
        soloView.classList.remove('hidden');
        if (soloStageFrame) soloStageFrame.classList.add('hidden');
        versusView.classList.add('hidden');
        soloHud.classList.add('hidden');
        roomMenu.classList.remove('hidden');
        activeMode = 'menu';
        if (currentRoom) {
            positionRoomModeThumb(currentRoom.gameMode === 'infinite' ? 'infinite' : 'quick', false);
        }
    } else if (screen === 'solo') {
        versusView.classList.add('hidden');
        soloView.classList.remove('hidden');
        if (soloStageFrame) soloStageFrame.classList.remove('hidden');
        soloHud.classList.remove('hidden');
        activeMode = 'solo';
    } else if (screen === 'versus') {
        soloView.classList.add('hidden');
        if (soloStageFrame) soloStageFrame.classList.add('hidden');
        soloHud.classList.add('hidden');
        versusView.classList.remove('hidden');
        activeMode = 'versus';
    }
}

function showScreen(screen) {
    const prevScreen = currentScreen;
    const prevOverlay = MENU_OVERLAYS[prevScreen];
    const nextOverlay = MENU_OVERLAYS[screen];
    const prevCard = getMenuCardForScreen(prevScreen);
    const nextCard = getMenuCardForScreen(screen);

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canMorph = Boolean(
        !prefersReducedMotion &&
        menuMorphShell &&
        prevScreen &&
        prevScreen !== screen &&
        prevOverlay &&
        nextOverlay &&
        prevCard &&
        nextCard &&
        !prevOverlay.classList.contains('hidden')
    );

    clearMenuTransitionState();
    currentScreen = screen;
    if (screen !== 'solo') {
        clearSoloCountdown();
    }

    if (currentScreen !== 'room' && roomModeThumb) {
        delete roomModeThumb.dataset.positioned;
    }
    if (!canMorph) {
        applyScreenImmediate(screen);
        return;
    }

    // Smooth 3-step morph transition:
    // 1) Fade out old menu contents (130ms)
    // 2) Morph frosted glass card block to fit new menu (280ms)
    // 3) Fade in new menu contents (180ms)
    const token = menuTransitionToken;
    isMenuMorphing = true;

    // Close any open popups/modals cleanly
    if (customMapOptionsModal) customMapOptionsModal.classList.add('hidden');
    editingCustomMapId = null;
    if (patchNotesPopup) patchNotesPopup.classList.add('hidden');
    if (patchNotesBtn) patchNotesBtn.setAttribute('aria-expanded', 'false');
    pauseMenu.classList.add('hidden');
    pauseMenu.classList.remove('flex');
    if (menuShowLightsBackdrop) menuShowLightsBackdrop.classList.remove('hidden');
    syncBmcWidgetVisibility();

    if (screen === 'start' && epilepsyDismissed) {
        audio.startMenuMusic();
    }
    activeMode = 'menu';

    // Step 1: Fade out current menu content while keeping its card block steady
    prevOverlay.style.pointerEvents = 'none';
    prevCard.classList.add('menu-content-fade-out');

    const t1 = setTimeout(() => {
        if (token !== menuTransitionToken) return;

        const fromRect = prevCard.getBoundingClientRect();
        const fromShadow = getComputedStyle(prevCard).boxShadow;

        // Place morph shell at exact old card rect (no transition yet)
        menuMorphShell.style.transition = 'none';
        menuMorphShell.style.left = `${fromRect.left}px`;
        menuMorphShell.style.top = `${fromRect.top}px`;
        menuMorphShell.style.width = `${fromRect.width}px`;
        menuMorphShell.style.height = `${fromRect.height}px`;
        menuMorphShell.style.boxShadow = fromShadow;
        menuMorphShell.classList.remove('hidden');

        // Hide old overlay and reset its card classes
        prevOverlay.classList.add('hidden');
        prevOverlay.style.pointerEvents = '';
        prevCard.classList.remove('menu-content-fade-out');

        // Measure target card size & position off-screen (invisible, non-interactive)
        nextOverlay.style.visibility = 'hidden';
        nextOverlay.style.pointerEvents = 'none';
        nextOverlay.classList.remove('hidden');
        const toRect = nextCard.getBoundingClientRect();
        nextOverlay.classList.add('hidden');
        nextOverlay.style.visibility = '';
        nextOverlay.style.pointerEvents = '';

        // Step 2: Animate morph shell resizing smoothly into the target card bounds
        void menuMorphShell.offsetWidth;
        menuMorphShell.style.transition = '';
        menuMorphShell.style.left = `${toRect.left}px`;
        menuMorphShell.style.top = `${toRect.top}px`;
        menuMorphShell.style.width = `${toRect.width}px`;
        menuMorphShell.style.height = `${toRect.height}px`;
        menuMorphShell.style.boxShadow = '';

        const t2 = setTimeout(() => {
            if (token !== menuTransitionToken) return;

            // Step 3: Handoff to the real target card and fade its contents in
            nextCard.classList.add('menu-content-hidden');
            nextOverlay.classList.remove('hidden');
            menuMorphShell.classList.add('hidden');
            if (screen === 'room' && currentRoom) {
                positionRoomModeThumb(currentRoom.gameMode === 'infinite' ? 'infinite' : 'quick', false);
            }

            void nextCard.offsetWidth;
            nextCard.classList.remove('menu-content-hidden');
            nextCard.classList.add('menu-content-fade-in');

            const t3 = setTimeout(() => {
                if (token !== menuTransitionToken) return;
                nextCard.classList.remove('menu-content-fade-in');
                isMenuMorphing = false;
            }, 190);
            menuTransitionTimers.push(t3);
        }, 285);
        menuTransitionTimers.push(t2);
    }, 135);
    menuTransitionTimers.push(t1);
}

function showLobbyError(msg) {
    lobbyError.textContent = msg;
    lobbyError.classList.remove('hidden');
    setTimeout(() => lobbyError.classList.add('hidden'), 4000);
}

// ==================== SOLO TRACK SELECT ====================
function appendTrackSectionHeader(titleText, subtitleText = '') {
    const header = document.createElement('div');
    header.className = 'col-span-full flex items-center justify-between pt-1 pb-0.5 px-0.5';
    header.innerHTML = `
        <span class="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">${escapeHtml(titleText)}</span>
        ${subtitleText ? `<span class="text-[11px] text-gray-500">${escapeHtml(subtitleText)}</span>` : ''}
    `;
    soloTrackList.appendChild(header);
}

function renderCustomMapCard(customMap) {
    const mapOpts = getCustomMapOptions(customMap);
    const customized = isCustomMapCustomized(customMap);
    const playable = buildPlayableCustomTrack(customMap, null, mapOpts);
    const activeDiff = customMap.difficulties.find(d => d.key === customMap.selectedDifficultyKey) || customMap.difficulties[0];
    const best = getTrackHighScore(playable.id);
    const isPreviewing = previewingTrackId === customMap.id;

    const card = document.createElement('div');
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.className = `cursor-pointer text-left p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border-2 transition-all group ${
        isPreviewing ? 'border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.25)]' : 'border-blue-500/30 hover:border-blue-400'
    }`;
    card.style.setProperty('--accent', playable.accent);

    const coverHtml = customMap.coverUrl
        ? `<img src="${customMap.coverUrl}" alt="" class="w-11 h-11 rounded-xl object-cover border border-white/10 shrink-0">`
        : `<div class="w-11 h-11 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-blue-400 font-black text-lg shrink-0">♪</div>`;

    const charLabel = activeDiff.characteristic === 'Standard'
        ? 'Standard · 2-Saber'
        : activeDiff.characteristic;

    const diffPillsHtml = customMap.difficulties.map(d => {
        const isSelected = d.key === activeDiff.key;
        const shortLabel = formatDifficultyLabel(d.difficulty);
        const charPrefix = customMap.difficulties.some(other => other.characteristic !== d.characteristic)
            ? `${d.characteristic === 'OneSaber' ? '1S ' : ''}`
            : '';
        return `
            <button type="button" data-diff-key="${escapeHtml(d.key)}" class="custom-diff-pill px-2 py-0.5 rounded-full text-[10px] font-bold transition ${
                isSelected
                    ? `${difficultyBadgeClass(shortLabel)} ring-1 ring-white/40`
                    : 'bg-slate-800/90 hover:bg-slate-700 text-gray-400 border border-white/10'
            }" title="${escapeHtml(d.customLabel || `${d.characteristic} ${shortLabel}`)}">
                ${escapeHtml(charPrefix + shortLabel)}
            </button>
        `;
    }).join('');

    card.innerHTML = `
        <div class="flex items-start gap-3 mb-2">
            ${coverHtml}
            <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-1.5">
                    <span class="font-black text-sm sm:text-base text-white truncate" title="${escapeHtml(customMap.title)}">${escapeHtml(customMap.title)}</span>
                    <button type="button" class="delete-custom-btn p-1 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0" title="Remove custom map">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
                <p class="text-[11px] text-gray-400 truncate">${escapeHtml(customMap.artist)}${customMap.mapper ? ` · ${escapeHtml(customMap.mapper)}` : ''}</p>
                <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span class="text-[10px] px-1.5 py-0.5 rounded font-bold ${characteristicBadgeClass(activeDiff.characteristic)}">${escapeHtml(charLabel)}</span>
                    <span class="text-[11px] font-bold ${best > 0 ? 'text-yellow-400' : 'text-gray-500'} ml-auto">
                        🏆 ${best > 0 ? best.toLocaleString() : '—'}
                    </span>
                </div>
            </div>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap mb-2.5">
            ${diffPillsHtml}
        </div>
        <div class="flex items-center justify-between gap-2">
            <div class="text-[11px] text-gray-400 font-mono leading-snug min-w-0">
                <div class="truncate">${customMap.bpm} BPM - ${playable.noteCount} ${playable.noteCount === 1 ? 'Note' : 'Notes'}</div>
                <div class="truncate">${playable.heartCount} ${playable.heartCount === 1 ? '1-Up' : '1-Ups'} - ${playable.bombCount} ${playable.bombCount === 1 ? 'Bomb' : 'Bombs'}</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" class="custom-options-btn p-1.5 rounded-lg transition shrink-0 ${
                    customized
                        ? 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-400/40'
                        : 'bg-slate-800 hover:bg-slate-700 text-gray-300 hover:text-blue-300 border border-white/10'
                }" title="Map Options (${mapOpts.noteDensity}% notes · ${formatDiagonalLabel(mapOpts.diagonalAnyPct)})">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z">
                        </path>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                    </svg>
                </button>
                <button type="button" class="preview-track-btn px-2.5 py-1 rounded-lg text-[11px] font-bold transition shrink-0 ${
                    isPreviewing
                        ? 'bg-red-500 text-white shadow-[0_0_12px_rgba(239,68,68,0.45)]'
                        : 'bg-slate-800 hover:bg-slate-700 text-blue-300 border border-white/10'
                }">
                    ${isPreviewing ? '⏹ Stop' : '▶ Preview'}
                </button>
            </div>
        </div>
        <div class="mt-2.5 h-0.5 rounded-full" style="background:${playable.accent}; opacity:${isPreviewing ? 0.95 : 0.55}"></div>
    `;

    card.querySelectorAll('.custom-diff-pill').forEach(pill => {
        pill.addEventListener('click', (e) => {
            e.stopPropagation();
            const newKey = pill.getAttribute('data-diff-key');
            if (!newKey || newKey === customMap.selectedDifficultyKey) return;
            customMap.selectedDifficultyKey = newKey;
            saveCustomMap(customMap);
            buildSoloTrackList();
        });
    });

    const deleteBtn = card.querySelector('.delete-custom-btn');
    deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (previewingTrackId === customMap.id) {
            previewingTrackId = null;
            audio.stopPreview(true);
        }
        customMaps = customMaps.filter(m => m.id !== customMap.id);
        revokeCustomMapUrls(customMap);
        await deleteCustomMap(customMap.id);
        buildSoloTrackList();
        showCustomImportStatus(`Removed "${customMap.title}".`, 'info', 3000);
    });

    const optionsBtn = card.querySelector('.custom-options-btn');
    if (optionsBtn) {
        optionsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openCustomMapOptionsModal(customMap);
        });
    }

    const previewBtn = card.querySelector('.preview-track-btn');
    previewBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.ensureContext();
        if (previewingTrackId === customMap.id) {
            previewingTrackId = null;
            audio.stopPreview(true);
        } else {
            previewingTrackId = customMap.id;
            audio.playPreview(playable.src, playable.previewStartTime ?? 22);
        }
        buildSoloTrackList();
    });

    const launchCustom = () => {
        previewingTrackId = null;
        audio.ensureContext();
        audio.stopMenuMusic();
        const trackToPlay = buildPlayableCustomTrack(customMap, null, getCustomMapOptions(customMap));
        currentSoloTrack = trackToPlay;
        startSolo(trackToPlay);
    };

    card.addEventListener('click', launchCustom);
    card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            launchCustom();
        }
    });

    soloTrackList.appendChild(card);
}

function buildSoloTrackList() {
    const prevScrollTop = soloTrackList.scrollTop;
    soloTrackList.innerHTML = '';

    if (customMaps.length > 0) {
        appendTrackSectionHeader(
            `Custom Beat Saber Maps (${customMaps.length})`,
            'Saved locally · Solo only'
        );
        customMaps.forEach(renderCustomMapCard);
        appendTrackSectionHeader('Built-in Tracks');
    }

    TRACKS.forEach(track => {
        const best = getTrackHighScore(track.id);
        const isPreviewing = previewingTrackId === track.id;

        const card = document.createElement('div');
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.className = `cursor-pointer text-left p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border-2 transition-all group ${
            isPreviewing ? 'border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.25)]' : 'border-blue-500/30 hover:border-blue-400'
        }`;
        card.style.setProperty('--accent', track.accent);
        card.innerHTML = `
            <div class="flex items-center justify-between gap-2 mb-1.5">
                <span class="font-black text-base text-white truncate">${track.title}</span>
                <span class="text-xs px-2 py-0.5 rounded-full font-bold shrink-0 ${difficultyBadgeClass(track.difficulty)}">${track.difficulty}</span>
            </div>
            <div class="flex items-center justify-between gap-2 mb-2.5">
                <p class="text-xs text-gray-400 truncate">${track.artist}</p>
                <span class="text-[11px] font-bold shrink-0 ${best > 0 ? 'text-yellow-400' : 'text-gray-500'}">
                    🏆 ${best > 0 ? best.toLocaleString() : '—'}
                </span>
            </div>
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 text-[11px] text-gray-500 font-mono">
                    <span>🎵 ${track.bpm}</span>
                    <span>⬆⬇ ${track.noteCount}</span>
                    <span>💣 ${track.bombCount}</span>
                </div>
                <button type="button" data-preview-id="${track.id}" class="preview-track-btn px-2.5 py-1 rounded-lg text-[11px] font-bold transition shrink-0 ${
                    isPreviewing
                        ? 'bg-red-500 text-white shadow-[0_0_12px_rgba(239,68,68,0.45)]'
                        : 'bg-slate-800 hover:bg-slate-700 text-blue-300 border border-white/10'
                }">
                    ${isPreviewing ? '⏹ Stop' : '▶ Preview'}
                </button>
            </div>
            <div class="mt-2.5 h-0.5 rounded-full" style="background:${track.accent}; opacity:${isPreviewing ? 0.95 : 0.45}"></div>
        `;

        const previewBtn = card.querySelector('.preview-track-btn');
        previewBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            audio.ensureContext();
            if (previewingTrackId === track.id) {
                previewingTrackId = null;
                audio.stopPreview(true);
            } else {
                previewingTrackId = track.id;
                audio.playPreview(track.src, 22);
            }
            buildSoloTrackList();
        });

        const launchTrack = () => {
            previewingTrackId = null;
            audio.ensureContext();
            audio.stopMenuMusic();
            currentSoloTrack = track;
            startSolo(track);
        };

        card.addEventListener('click', launchTrack);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                launchTrack();
            }
        });

        soloTrackList.appendChild(card);
    });
    soloTrackList.scrollTop = prevScrollTop;
}

// ==================== GAME BOARDS ====================
const soloBoard = new BeatNinjaBoard(soloCanvas, {
    mode: 'solo',
    audio,
    worldWidth: VERSUS_WIDTH,
    worldHeight: VERSUS_HEIGHT,
    fixedWidth: VERSUS_WIDTH,
    boundsElement: soloView,
    callbacks: {
        onHudUpdate(h) {
            soloScoreEl.textContent = h.score;
            updateLifeSegments(soloLifeBar, h.lives, 'bg-blue-500');
            updateMultiplierElement(soloMultiplierEl, h.multiplier);
            if (soloSpeedBadge) {
                soloSpeedBadge.textContent = h.speedMultiplier > 1
                    ? `🔥 ${h.speedMultiplier.toFixed(2).replace(/\.?0+$/, '')}x`
                    : '1.0x Speed';
            }
        },
        onMultiplierChange(mult, up) {
            if (up) {
                soloMultiplierEl.classList.add('multiplier-bounce');
                setTimeout(() => soloMultiplierEl.classList.remove('multiplier-bounce'), 550);
            }
        },
        onFullLifeBounce() {
            soloLifeBar.classList.add('shake');
            setTimeout(() => soloLifeBar.classList.remove('shake'), 450);
        },
        onGameOver(stats) {
            soloHud.classList.add('hidden');
            audio.pauseMusic();
            audio.defeat();
            finalScoreEl.textContent = stats.score;
            const trackId = currentSoloTrack?.id;
            const trackBest = saveTrackHighScore(trackId, stats.score);
            highScoreMenuEl.textContent = trackBest;
            openModalFade(soloGameOverMenu, true);
        }
    }
});

const localBoard = new BeatNinjaBoard(localVersusCanvas, {
    mode: 'versus',
    audio,
    worldWidth: VERSUS_WIDTH,
    worldHeight: VERSUS_HEIGHT,
    callbacks: {
        onHudUpdate(h) {
            localScoreEl.textContent = h.score;
            updateLifeSegments(localLifeBar, h.lives, 'bg-blue-500');
            updateMultiplierElement(localMultiplierEl, h.multiplier);
            localSabotageBar.style.width = `${Math.min(100, Math.round(h.sabotageCharge))}%`;
            localBombsSentEl.textContent = h.bombsSent;
            if (versusSpeedBadge && activeVersusMode === 'infinite') {
                versusSpeedBadge.textContent = h.speedMultiplier > 1
                    ? `🔥 ${h.speedMultiplier.toFixed(2).replace(/\.?0+$/, '')}x`
                    : '∞ 1.0x';
            }
            updateScoreLead();
        },
        onMultiplierChange(mult, up) {
            if (up) {
                localMultiplierEl.classList.add('multiplier-bounce');
                setTimeout(() => localMultiplierEl.classList.remove('multiplier-bounce'), 550);
            }
        },
        onFullLifeBounce() {
            localLifeBar.classList.add('shake');
            setTimeout(() => localLifeBar.classList.remove('shake'), 450);
        },
        onSendSabotage(count) {
            spawnSabotageProjectile('right', count);
            net.send({ type: 'send_sabotage', count });
        },
        onSongComplete(stats) {
            stopStateSync();
            audio.pauseMusic();
            net.send({ type: 'song_finished', stats });
        },
        onGameOver(stats) {
            stopStateSync();
            net.send({ type: 'player_lost', stats });
        }
    }
});

const remoteBoard = new BeatNinjaBoard(remoteVersusCanvas, {
    mode: 'mirror',
    worldWidth: VERSUS_WIDTH,
    worldHeight: VERSUS_HEIGHT,
    callbacks: {
        onHudUpdate(h) {
            remoteScoreEl.textContent = h.score;
            updateLifeSegments(remoteLifeBar, h.lives, 'bg-red-500');
            updateMultiplierElement(remoteMultiplierEl, h.multiplier);
            remoteSabotageBar.style.width = `${Math.min(100, Math.round(h.sabotageCharge))}%`;
            remoteBombsSentEl.textContent = h.bombsSent;
            updateScoreLead();
        }
    }
});

// ==================== SOLO FLOW ====================
function beginSoloPlayback(track) {
    countdownOverlay.classList.add('hidden');
    audio.ensureContext();
    audio.countdownTick(true);

    soloBoard.reset(track);
    audio.playTrack(track.src, 1.0, () => {
        // audio ended → board will detect via drift fallback, but also handle here
        if (soloBoard.state === 'playing') {
            soloBoard.handleSongEnded();
        }
    });
}

function runSoloCountdown(track) {
    let count = 3;
    const renderTick = () => {
        countdownOverlay.classList.remove('hidden');
        if (countdownTrackLabel) {
            countdownTrackLabel.textContent = `${track.title} — Get Ready!`;
        }
        countdownNumber.textContent = String(count);
        countdownNumber.classList.remove('countdown-pop');
        void countdownNumber.offsetWidth;
        countdownNumber.classList.add('countdown-pop');
        audio.countdownTick(false);
    };

    renderTick();
    soloCountdownTimer = setInterval(() => {
        if (activeMode !== 'solo') {
            clearSoloCountdown();
            return;
        }
        count -= 1;
        if (count > 0) {
            renderTick();
        } else {
            clearSoloCountdown();
            beginSoloPlayback(track);
        }
    }, 1000);
}

function startSolo(track) {
    clearSoloCountdown();
    audio.ensureContext();
    audio.stopMenuMusic();

    const selectCard = getMenuCardForScreen('soloSelect');
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const morphFromSelect = Boolean(
        !prefersReducedMotion &&
        menuMorphShell &&
        soloStageFrame &&
        currentScreen === 'soloSelect' &&
        selectCard &&
        !soloSelectMenu.classList.contains('hidden')
    );

    if (soloTrackBadge) {
        soloTrackBadge.textContent = track.isCustom
            ? `${track.title} (${track.difficulty}) — ${track.artist}`
            : `${track.title} — ${track.artist}`;
    }
    if (soloSpeedBadge) soloSpeedBadge.textContent = '1.0x Speed';
    soloScoreEl.textContent = '0';
    updateLifeSegments(soloLifeBar, 4, 'bg-blue-500');
    updateMultiplierElement(soloMultiplierEl, 1);

    if (!morphFromSelect) {
        showScreen('solo');
        soloBoard.resize();
        soloBoard.stop('idle');
        soloBoard.blocks = [];
        soloBoard.particles = [];
        soloBoard.floatingTexts = [];
        soloBoard.draw();
        runSoloCountdown(track);
        return;
    }

    // Smooth morph from Solo Track Select card -> full-height 600px Solo highway
    clearMenuTransitionState();
    const token = menuTransitionToken;
    isMenuMorphing = true;
    currentScreen = 'solo';
    activeMode = 'solo';

    if (customMapOptionsModal) customMapOptionsModal.classList.add('hidden');
    editingCustomMapId = null;
    if (patchNotesPopup) patchNotesPopup.classList.add('hidden');
    if (patchNotesBtn) patchNotesBtn.setAttribute('aria-expanded', 'false');
    if (menuShowLightsBackdrop) menuShowLightsBackdrop.classList.remove('hidden');
    syncBmcWidgetVisibility();

    // Step 1: Fade out track select contents
    soloSelectMenu.style.pointerEvents = 'none';
    selectCard.classList.add('menu-content-fade-out');

    const t1 = setTimeout(() => {
        if (token !== menuTransitionToken) return;

        const fromRect = selectCard.getBoundingClientRect();
        const fromShadow = getComputedStyle(selectCard).boxShadow;

        menuMorphShell.style.transition = 'none';
        menuMorphShell.style.left = `${fromRect.left}px`;
        menuMorphShell.style.top = `${fromRect.top}px`;
        menuMorphShell.style.width = `${fromRect.width}px`;
        menuMorphShell.style.height = `${fromRect.height}px`;
        menuMorphShell.style.borderRadius = '';
        menuMorphShell.style.backgroundColor = '';
        menuMorphShell.style.borderColor = '';
        menuMorphShell.style.boxShadow = fromShadow;
        menuMorphShell.classList.remove('hidden');

        soloSelectMenu.classList.add('hidden');
        soloSelectMenu.style.pointerEvents = '';
        selectCard.classList.remove('menu-content-fade-out');

        // Prepare & measure full-height Solo highway off-screen
        soloView.classList.remove('hidden');
        versusView.classList.add('hidden');
        soloStageFrame.style.visibility = 'hidden';
        soloStageFrame.classList.remove('hidden');
        soloHud.classList.add('hidden');
        soloBoard.resize();
        soloBoard.stop('idle');
        soloBoard.blocks = [];
        soloBoard.particles = [];
        soloBoard.floatingTexts = [];
        soloBoard.draw();
        const toRect = soloCanvas.getBoundingClientRect();
        soloStageFrame.classList.add('hidden');
        soloStageFrame.style.visibility = '';

        // Step 2: Morph shell smoothly into the full-height 600px Solo highway
        void menuMorphShell.offsetWidth;
        menuMorphShell.style.transition = '';
        menuMorphShell.style.left = `${toRect.left}px`;
        menuMorphShell.style.top = `${toRect.top}px`;
        menuMorphShell.style.width = `${toRect.width}px`;
        menuMorphShell.style.height = `${toRect.height}px`;
        menuMorphShell.style.borderRadius = '0px';
        menuMorphShell.style.backgroundColor = '#0f172a';
        menuMorphShell.style.borderColor = 'rgba(59, 130, 246, 0.35)';
        menuMorphShell.style.boxShadow = '0 0 50px rgba(59, 130, 246, 0.18)';

        const t2 = setTimeout(() => {
            if (token !== menuTransitionToken) return;

            // Step 3: Handoff to live Solo highway, fade in HUD, and start countdown
            soloStageFrame.classList.remove('hidden');
            soloHud.classList.remove('hidden', 'solo-hud-fade-in');
            void soloHud.offsetWidth;
            soloHud.classList.add('solo-hud-fade-in');
            menuMorphShell.classList.add('hidden');
            menuMorphShell.style.borderRadius = '';
            menuMorphShell.style.backgroundColor = '';
            menuMorphShell.style.borderColor = '';
            menuMorphShell.style.boxShadow = '';
            isMenuMorphing = false;

            runSoloCountdown(track);
        }, 285);
        menuTransitionTimers.push(t2);
    }, 135);
    menuTransitionTimers.push(t1);
}

function restartSoloCurrentTrack() {
    if (!currentSoloTrack) return;
    startSolo(currentSoloTrack);
}

const DEFAULT_SOLO_BLOCK_COLORS = ['#ef4444', '#3b82f6'];
const SOLO_BLOCK_COLORS_STORAGE_KEY = 'beatNinjaSoloBlockColors';
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

let soloBlockColorsOverride = null;
try {
    const savedColors = JSON.parse(localStorage.getItem(SOLO_BLOCK_COLORS_STORAGE_KEY) || 'null');
    if (savedColors && HEX_COLOR_RE.test(savedColors.left) && HEX_COLOR_RE.test(savedColors.right)) {
        soloBlockColorsOverride = [savedColors.left.toLowerCase(), savedColors.right.toLowerCase()];
    }
} catch {
    soloBlockColorsOverride = null;
}

function syncSoloBlockColorsUI() {
    const hasOverride = Array.isArray(soloBlockColorsOverride);
    const hasLevelColors = activeMode === 'solo' && Array.isArray(currentSoloTrack?.blockColors) && currentSoloTrack.blockColors.length === 2;
    const activePair = hasOverride
        ? soloBlockColorsOverride
        : (hasLevelColors ? currentSoloTrack.blockColors : DEFAULT_SOLO_BLOCK_COLORS);

    if (blockColorLeftInput) blockColorLeftInput.value = activePair[0];
    if (blockColorRightInput) blockColorRightInput.value = activePair[1];
    if (blockColorLeftSwatch) blockColorLeftSwatch.style.backgroundColor = activePair[0];
    if (blockColorRightSwatch) blockColorRightSwatch.style.backgroundColor = activePair[1];
    if (blockColorsResetBtn) blockColorsResetBtn.classList.toggle('hidden', !hasOverride);
    if (blockColorsHint) {
        if (hasOverride) {
            blockColorsHint.textContent = 'Custom colors applied to all Solo tracks';
        } else if (hasLevelColors) {
            blockColorsHint.textContent = "Using this Beat Saber map's level colors";
        } else {
            blockColorsHint.textContent = 'Default (Beat Saber maps use level colors)';
        }
    }
}

function applySoloBlockColors(colors) {
    if (Array.isArray(colors) && HEX_COLOR_RE.test(colors[0]) && HEX_COLOR_RE.test(colors[1])) {
        soloBlockColorsOverride = [colors[0].toLowerCase(), colors[1].toLowerCase()];
        try {
            localStorage.setItem(SOLO_BLOCK_COLORS_STORAGE_KEY, JSON.stringify({
                left: soloBlockColorsOverride[0],
                right: soloBlockColorsOverride[1]
            }));
        } catch {}
    } else {
        soloBlockColorsOverride = null;
        try {
            localStorage.removeItem(SOLO_BLOCK_COLORS_STORAGE_KEY);
        } catch {}
    }
    soloBoard.setCustomBlockColors(soloBlockColorsOverride);
    syncSoloBlockColorsUI();
}

function pauseSolo() {
    if (activeMode !== 'solo' || soloBoard.state !== 'playing') return;
    soloBoard.pause();
    audio.pauseMusic();
    soloHud.classList.add('hidden');
    pauseTitle.textContent = 'Paused';
    resumeButton.classList.remove('hidden');
    restartFromPauseButton.classList.remove('hidden');
    exitToMenuButton.classList.remove('hidden');
    if (blockColorsRow) blockColorsRow.classList.remove('hidden');
    syncSoloBlockColorsUI();
    exitToMenuButton.textContent = 'Back to Main Menu';
    resumeButton.textContent = 'Resume';
    openModalFade(pauseMenu, true);
}

function openSoloSelectSettings() {
    pauseTitle.textContent = 'Solo Settings';
    resumeButton.textContent = 'Done';
    resumeButton.classList.remove('hidden');
    restartFromPauseButton.classList.add('hidden');
    exitToMenuButton.classList.add('hidden');
    if (blockColorsRow) blockColorsRow.classList.remove('hidden');
    syncSoloBlockColorsUI();
    openModalFade(pauseMenu, true);
}

function resumeGameModal() {
    closeModalFade(pauseMenu, {
        removeFlex: true,
        onComplete: () => {
            if (activeMode === 'solo' && soloBoard.state === 'paused') {
                soloBoard.resume();
                soloHud.classList.remove('hidden', 'solo-hud-fade-in');
                void soloHud.offsetWidth;
                soloHud.classList.add('solo-hud-fade-in');
                audio.resumeMusic();
            }
        }
    });
}

function openVersusSettings() {
    if (activeMode !== 'versus') return;
    pauseTitle.textContent = 'Match Settings';
    resumeButton.textContent = 'Back to Match';
    resumeButton.classList.remove('hidden');
    restartFromPauseButton.classList.add('hidden');
    exitToMenuButton.classList.remove('hidden');
    if (blockColorsRow) blockColorsRow.classList.add('hidden');
    exitToMenuButton.textContent = 'Forfeit & Leave Match';
    openModalFade(pauseMenu, true);
}

// ==================== VERSUS FLOW ====================
function startStateSync() {
    stopStateSync();
    stateSyncTimer = setInterval(() => {
        if (activeMode === 'versus' && localBoard.state === 'playing') {
            net.send({
                type: 'state_update',
                state: localBoard.exportNetworkState()
            });
        }
    }, 50); // 20 Hz
}

function stopStateSync() {
    if (stateSyncTimer) {
        clearInterval(stateSyncTimer);
        stateSyncTimer = null;
    }
}

function stopVoteCountdown() {
    if (voteCountdownInterval) {
        clearInterval(voteCountdownInterval);
        voteCountdownInterval = null;
    }
}

function startVoteCountdown(durationSec) {
    stopVoteCountdown();
    voteEndTime = Date.now() + durationSec * 1000;
    voteCountdownInterval = setInterval(() => {
        const remaining = Math.max(0, (voteEndTime - Date.now()) / 1000);
        voteTimerEl.textContent = Math.ceil(remaining);
        voteTimerBar.style.width = `${(remaining / durationSec) * 100}%`;
        if (remaining <= 0) stopVoteCountdown();
    }, 100);
}

function renderVoteScreen(candidates, myVote, bothVoted) {
    voteCandidates.innerHTML = '';
    candidates.forEach(rawTrack => {
        const track = getTrackById(rawTrack.id) || rawTrack;
        const isVoted = myVote === track.id;
        const btn = document.createElement('button');
        btn.className = `relative text-left p-4 rounded-2xl border-2 transition-all ${
            isVoted
                ? 'border-blue-400 bg-blue-500/15 shadow-[0_0_18px_rgba(59,130,246,0.3)]'
                : 'border-white/10 bg-slate-900/70 hover:border-white/25'
        }`;
        btn.disabled = Boolean(myVote);
        btn.innerHTML = `
            <div class="flex items-center justify-between mb-1.5">
                <span class="font-black text-sm sm:text-base text-white truncate max-w-[140px]">${track.title}</span>
                <span class="text-[11px] px-2 py-0.5 rounded-full font-bold ${difficultyBadgeClass(track.difficulty)}">${track.difficulty}</span>
            </div>
            <p class="text-xs text-gray-400 mb-2">${track.artist}</p>
            <div class="flex items-center gap-2 text-[11px] text-gray-500 font-mono">
                <span>${track.bpm} BPM</span>
                <span>${track.noteCount ?? '--'} notes</span>
            </div>
        `;
        btn.addEventListener('click', () => {
            if (myVote) return;
            myVoteId = track.id;
            net.send({ type: 'vote_song', trackId: track.id });
            renderVoteScreen(candidates, myVoteId, bothVoted);
        });
        voteCandidates.appendChild(btn);
    });

    if (bothVoted) {
        voteStatusLine.textContent = 'Both players voted — finalizing...';
    } else if (myVote) {
        voteStatusLine.textContent = 'Voted! Waiting for opponent...';
    } else {
        voteStatusLine.textContent = 'Pick a track to play!';
    }
}

function showVoteResult(track) {
    stopVoteCountdown();
    voteResultTitle.textContent = track.title;
    voteResultArtist.textContent = track.artist;
    voteResultAccent.style.background = track.accent;
    voteResultBadges.innerHTML = `
        <span class="text-[11px] px-2.5 py-1 rounded-full font-bold ${difficultyBadgeClass(track.difficulty)}">${track.difficulty}</span>
        <span class="text-[11px] px-2.5 py-1 rounded-full font-bold bg-slate-700 text-gray-300 font-mono">${track.bpm} BPM</span>
        <span class="text-[11px] px-2.5 py-1 rounded-full font-bold bg-slate-700 text-gray-300">${track.noteCount} notes</span>
    `;
    morphVersusOverlay(songVoteOverlay, voteResultOverlay, 100, 220);
}

function formatClock(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

function updateLobbyModeButtons() {
    if (!modeQuickPlayBtn || !modeInfiniteBtn) return;
    const isQuick = selectedVersusMode === 'quick';

    modeQuickPlayBtn.classList.toggle('mode-card-active-blue', isQuick);
    modeQuickPlayBtn.classList.toggle('mode-card-idle', !isQuick);
    modeQuickPlayBtn.classList.toggle('hover:border-blue-400/50', !isQuick);
    modeQuickPlayBtn.style.borderColor = isQuick ? '#60a5fa' : 'rgba(255, 255, 255, 0.12)';
    modeQuickPlayBtn.style.backgroundColor = isQuick ? 'rgba(59, 130, 246, 0.18)' : 'rgba(15, 23, 42, 0.72)';
    modeQuickPlayBtn.style.boxShadow = isQuick ? '0 0 18px rgba(59, 130, 246, 0.35)' : 'none';

    modeInfiniteBtn.classList.toggle('mode-card-active-red', !isQuick);
    modeInfiniteBtn.classList.toggle('mode-card-idle', isQuick);
    modeInfiniteBtn.classList.toggle('hover:border-red-400/50', isQuick);
    modeInfiniteBtn.style.borderColor = !isQuick ? '#f87171' : 'rgba(255, 255, 255, 0.12)';
    modeInfiniteBtn.style.backgroundColor = !isQuick ? 'rgba(239, 68, 68, 0.18)' : 'rgba(15, 23, 42, 0.72)';
    modeInfiniteBtn.style.boxShadow = !isQuick ? '0 0 18px rgba(239, 68, 68, 0.35)' : 'none';
}

function positionRoomModeThumb(mode, animate = true) {
    if (!roomModeThumb || !roomModeQuickBtn || !roomModeInfiniteBtn) return;
    const isQuick = mode !== 'infinite';
    const activeBtn = isQuick ? roomModeQuickBtn : roomModeInfiniteBtn;
    const width = activeBtn.offsetWidth;
    if (width <= 0) return;

    const alreadyPositioned = roomModeThumb.dataset.positioned === '1';
    const useAnimation = animate && alreadyPositioned;

    if (!useAnimation) {
        roomModeThumb.style.transition = 'none';
    } else {
        roomModeThumb.style.transition = '';
    }
    roomModeThumb.style.width = `${width}px`;
    roomModeThumb.style.transform = `translateX(${activeBtn.offsetLeft - 4}px)`;
    roomModeThumb.style.backgroundColor = isQuick ? '#3b82f6' : '#ef4444';
    roomModeThumb.style.boxShadow = isQuick
        ? '0 0 12px rgba(59, 130, 246, 0.45)'
        : '0 0 12px rgba(239, 68, 68, 0.45)';
    roomModeThumb.dataset.positioned = '1';
    if (!useAnimation) {
        void roomModeThumb.offsetWidth;
        roomModeThumb.style.transition = '';
    }
}

function renderRoomStaging(room) {
    currentRoom = room;
    roomCodeDisplay.textContent = room.code;
    copyFeedback.textContent = '';

    const mode = room.gameMode === 'infinite' ? 'infinite' : 'quick';
    const me = room.players.find(p => p.id === net.playerId);
    const isHost = Boolean(me?.isHost);

    if (roomModeQuickBtn && roomModeInfiniteBtn) {
        roomModeQuickBtn.disabled = !isHost;
        roomModeInfiniteBtn.disabled = !isHost;
        roomModeQuickBtn.className = `relative z-10 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors duration-200 ${
            mode === 'quick'
                ? 'text-white'
                : 'text-gray-400 ' + (isHost ? 'hover:text-white cursor-pointer' : 'opacity-50 cursor-default')
        }`;
        roomModeInfiniteBtn.className = `relative z-10 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors duration-200 ${
            mode === 'infinite'
                ? 'text-white'
                : 'text-gray-400 ' + (isHost ? 'hover:text-white cursor-pointer' : 'opacity-50 cursor-default')
        }`;
        positionRoomModeThumb(mode, !roomMenu.classList.contains('hidden'));
    }
    if (roomModeHint) {
        const desc = mode === 'quick'
            ? '1 song · Most points or knockout wins'
            : 'Loops faster each round · Last ninja standing';
        roomModeHint.textContent = isHost ? `${desc} (Host)` : desc;
    }

    const p1 = room.players[0];
    const p2 = room.players[1];

    if (p1) {
        slot1Name.textContent = p1.name + (p1.id === net.playerId ? ' (You)' : '');
        slot1Status.textContent = p1.ready ? 'READY' : 'Not Ready';
        slot1Status.className = p1.ready
            ? 'inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
            : 'inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-700 text-gray-300';
    }

    if (p2) {
        slot2Name.textContent = p2.name + (p2.id === net.playerId ? ' (You)' : '');
        slot2Name.classList.remove('text-gray-500');
        slot2Status.textContent = p2.ready ? 'READY' : 'Not Ready';
        slot2Status.className = p2.ready
            ? 'inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
            : 'inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-700 text-gray-300';
    } else {
        slot2Name.textContent = 'Waiting...';
        slot2Name.classList.add('text-gray-500');
        slot2Status.textContent = 'Empty';
        slot2Status.className = 'inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-800 text-gray-500';
    }

    myReady = Boolean(me?.ready);

    if (room.players.length < 2) {
        readyToggleBtn.disabled = true;
        readyToggleBtn.textContent = 'Waiting for Opponent...';
    } else {
        readyToggleBtn.disabled = false;
        readyToggleBtn.textContent = myReady ? 'Cancel Ready' : 'Ready Up!';
        readyToggleBtn.className = myReady
            ? 'w-full py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xl transition'
            : 'w-full py-3.5 rounded-full bg-blue-500 hover:bg-blue-400 text-white font-black text-xl transition';
    }
}

function prepareVersusArena(room, track = null, keepOverlayState = false) {
    currentRoom = room;
    activeVersusMode = room.gameMode === 'infinite' ? 'infinite' : 'quick';
    const me = room.players.find(p => p.id === net.playerId) || { name: getPlayerName() };
    const opp = room.players.find(p => p.id !== net.playerId) || { name: 'Opponent' };

    localPlayerNameHud.textContent = me.name;
    remotePlayerNameHud.textContent = opp.name;
    const modeTag = activeVersusMode === 'quick' ? 'VERSUS' : 'VERSUS INFINITE';
    versusRoomBadge.textContent = room.isQuickMatch ? modeTag : `${modeTag} · ROOM ${room.code}`;
    if (activeVersusMode === 'quick') {
        versusSpeedBadge.className = 'px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono text-[11px] font-bold shrink-0';
        versusSpeedBadge.textContent = track ? `⏱ ${formatClock(track.duration)}` : '⚡ 1 SONG';
    } else {
        versusSpeedBadge.className = 'px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-mono text-[11px] font-bold shrink-0';
        versusSpeedBadge.textContent = '∞ 1.0x';
    }
    if (track) {
        versusTrackBadge.textContent = `${track.title} — ${track.artist}`;
    } else {
        versusTrackBadge.textContent = 'Voting...';
    }

    // Reset HUD counters for a clean fresh match / rematch
    localScoreEl.textContent = '0';
    remoteScoreEl.textContent = '0';
    updateMultiplierElement(localMultiplierEl, 1);
    updateMultiplierElement(remoteMultiplierEl, 1);
    updateLifeSegments(localLifeBar, 4, 'bg-blue-500');
    updateLifeSegments(remoteLifeBar, 4, 'bg-red-500');
    localSabotageBar.style.width = '0%';
    remoteSabotageBar.style.width = '0%';
    localBombsSentEl.textContent = '0';
    remoteBombsSentEl.textContent = '0';
    scoreLeadBadge.textContent = 'TIED';
    scoreLeadBadge.classList.remove('text-blue-300', 'text-red-300');
    scoreLeadBadge.classList.add('text-gray-300');

    if (keepOverlayState) {
        currentScreen = 'versus';
        activeMode = 'versus';
        startMenu.classList.add('hidden');
        soloSelectMenu.classList.add('hidden');
        lobbyMenu.classList.add('hidden');
        roomMenu.classList.add('hidden');
        soloView.classList.add('hidden');
        if (soloStageFrame) soloStageFrame.classList.add('hidden');
        soloHud.classList.add('hidden');
        if (menuShowLightsBackdrop) menuShowLightsBackdrop.classList.add('hidden');
        syncBmcWidgetVisibility();
        versusView.classList.remove('hidden');
    } else {
        showScreen('versus');
    }
    localBoard.resize();
    remoteBoard.resize();
    localBoard.stop('idle');
    remoteBoard.stop('idle');
    localBoard.draw();
    remoteBoard.draw();
}

function startVersusMatch(trackId, seed, room) {
    const track = getTrackById(trackId);
    prepareVersusArena(room, track);
    voteResultOverlay.classList.add('hidden');
    countdownOverlay.classList.add('hidden');

    audio.ensureContext();
    audio.countdownTick(true);

    localBoard.loopOnEnd = (activeVersusMode === 'infinite');
    localBoard.reset(track);
    remoteBoard.reset(track);
    remoteBoard.state = 'playing';

    startStateSync();
    audio.playTrack(track.src, 1.0, () => {
        if (localBoard.state === 'playing') {
            localBoard.handleSongEnded();
        }
    });
}

// ==================== NETWORK EVENTS ====================
net.on('connection_change', ({ connected }) => {
    if (connected) {
        versusModeBtn.disabled = false;
        net.send({ type: 'set_name', name: getPlayerName() });

        if (pendingRoomFromUrl) {
            const code = pendingRoomFromUrl.trim().toUpperCase().slice(0, 4);
            pendingRoomFromUrl = null;
            if (code) {
                showScreen('lobby');
                net.send({ type: 'join_room', code, name: getPlayerName() });
            }
        }
    }
});

net.on('server_stats', ({ onlineCount, queueCount }) => {
    lobbyOnlineBadge.textContent = `${onlineCount} online · ${queueCount} searching`;
});

net.on('latency', (ms) => {
    versusPing.textContent = `${ms}ms`;
});

net.on('queue_joined', ({ gameMode }) => {
    if (quickMatchSearchingLabel) {
        quickMatchSearchingLabel.textContent = gameMode === 'infinite'
            ? 'Searching for Versus Infinite opponent...'
            : 'Searching for Versus opponent...';
    }
    quickMatchIdle.classList.add('hidden');
    quickMatchSearching.classList.remove('hidden');
});

net.on('queue_cancelled', () => {
    quickMatchSearching.classList.add('hidden');
    quickMatchIdle.classList.remove('hidden');
});

net.on('match_found', ({ room }) => {
    currentRoom = room;
    quickMatchSearching.classList.add('hidden');
    quickMatchIdle.classList.remove('hidden');
    audio.stopMenuMusic();
    // Server immediately sends song_vote_start, which animates Lobby -> Fullscreen -> Song Vote
});

net.on('room_joined', ({ room }) => {
    showScreen('room');
    renderRoomStaging(room);
});

net.on('room_update', ({ room }) => {
    currentRoom = room;
    if (currentScreen === 'room') {
        renderRoomStaging(room);
    }
    if (!versusResultMenu.classList.contains('hidden')) {
        const opp = room.players.find(p => p.id !== net.playerId);
        if (opp?.rematch) {
            rematchStatusText.textContent = `${opp.name} wants a rematch!`;
        }
    }
});

net.on('room_error', ({ message }) => {
    showLobbyError(message);
});

net.on('left_room', () => {
    currentRoom = null;
    stopStateSync();
    stopVoteCountdown();
    audio.pauseMusic();
    audio.startMenuMusic();
    if (currentScreen !== 'lobby') {
        showScreen('lobby');
    }
});

net.on('song_vote_start', ({ candidates, durationSec, room }) => {
    audio.stopMenuMusic();
    transitionMenuToVersusVote(room, candidates, durationSec);
});

net.on('song_vote_update', ({ votes }) => {
    const myVote = votes[net.playerId] || myVoteId;
    const bothVoted = Object.keys(votes).length >= 2;
    const candidates = Array.from(voteCandidates.querySelectorAll('button')).length;
    if (candidates === 0) return;
    // Reconstruct candidates from DOM (track IDs stored as data attrs by renderVoteScreen)
    // We already have them in voteCandidates — just re-render with updated vote state
    const room = currentRoom;
    if (!room) return;
    // The server will send song_vote_result soon; just update status text
    if (bothVoted) {
        voteStatusLine.textContent = 'Both players voted — finalizing...';
    } else if (myVote) {
        voteStatusLine.textContent = 'Voted! Waiting for opponent...';
    }
});

net.on('song_vote_result', ({ trackId }) => {
    stopVoteCountdown();
    const track = getTrackById(trackId);
    showVoteResult(track);
});

net.on('match_countdown', ({ count, trackId, room }) => {
    // Cancel any in-progress vote overlay morph cleanly when countdown starts
    if (isMenuMorphing) {
        clearMenuTransitionState();
    }
    songVoteOverlay.classList.add('hidden');
    songVoteOverlay.classList.remove('modal-fade-in', 'modal-fade-out');

    // Smoothly fade out the "Playing Next" song info overlay to reveal the countdown underneath
    if (!voteResultOverlay.classList.contains('hidden')) {
        fadeOutOverlay(voteResultOverlay, 220);
    }

    const wasHidden = countdownOverlay.classList.contains('hidden');
    countdownOverlay.classList.remove('hidden', 'modal-fade-out');
    if (wasHidden) {
        openModalFade(countdownOverlay, true);
    }

    const track = getTrackById(trackId);
    if (countdownTrackLabel) {
        countdownTrackLabel.textContent = track ? `${track.title} — Get Ready!` : 'Get Ready';
    }

    countdownNumber.textContent = String(count);
    countdownNumber.classList.remove('countdown-pop');
    void countdownNumber.offsetWidth;
    countdownNumber.classList.add('countdown-pop');
    audio.countdownTick(false);
});

net.on('match_start', ({ trackId, seed, room }) => {
    countdownOverlay.classList.add('hidden');
    startVersusMatch(trackId, seed, room);
});

net.on('opponent_state', ({ state }) => {
    if (activeMode === 'versus') {
        remoteBoard.applyNetworkState(state);
    }
});

net.on('incoming_sabotage', ({ count }) => {
    if (activeMode === 'versus' && localBoard.state === 'playing') {
        spawnSabotageProjectile('left', count);
        localBoard.queueSabotage(count);
    }
});

net.on('match_end', ({ winnerId, reason, results }) => {
    // Ignore stale match_end if player already forfeited and is transitioning back to lobby
    if (activeMode !== 'versus') return;
    if (isMenuMorphing) {
        clearMenuTransitionState();
    }
    stopStateSync();
    stopVoteCountdown();
    localBoard.stop('ended');
    remoteBoard.stop('ended');
    audio.pauseMusic();
    countdownOverlay.classList.add('hidden');
    songVoteOverlay.classList.add('hidden');
    voteResultOverlay.classList.add('hidden');
    pauseMenu.classList.add('hidden');
    pauseMenu.classList.remove('flex', 'modal-fade-in');

    const isTie = reason === 'tie' || !winnerId;
    const iWon = !isTie && winnerId === net.playerId;
    if (isTie) {
        audio.victory();
        versusResultTitle.textContent = 'DRAW!';
        versusResultTitle.className = 'text-5xl sm:text-6xl font-black mb-1 text-amber-400';
    } else if (iWon) {
        audio.victory();
        versusResultTitle.textContent = 'VICTORY!';
        versusResultTitle.className = 'text-5xl sm:text-6xl font-black mb-1 text-blue-400';
    } else {
        audio.defeat();
        versusResultTitle.textContent = 'DEFEAT';
        versusResultTitle.className = 'text-5xl sm:text-6xl font-black mb-1 text-red-500';
    }

    const reasonText = {
        score: iWon ? 'You finished with the higher score!' : 'Opponent finished with the higher score!',
        tie: 'Song complete — you tied on points!',
        knockout: iWon ? 'Opponent ran out of lives!' : 'You ran out of lives!',
        forfeit: iWon ? 'Opponent forfeited.' : 'You forfeited.',
        opponent_disconnected: 'Opponent disconnected — you win!',
        opponent_forfeit: 'Opponent left the match — you win!'
    };
    versusResultSubtitle.textContent = reasonText[reason] || '';

    const myStats = results.find(r => r.id === net.playerId) || {
        name: localPlayerNameHud.textContent, score: localBoard.score,
        maxCombo: localBoard.maxCombo, bombsSent: localBoard.bombsSent
    };
    const oppStats = results.find(r => r.id !== net.playerId) || {
        name: remotePlayerNameHud.textContent, score: remoteBoard.score,
        maxCombo: remoteBoard.maxCombo, bombsSent: remoteBoard.bombsSent
    };

    resultMyName.textContent = myStats.name;
    resultMyScore.textContent = myStats.score;
    resultMyCombo.textContent = myStats.maxCombo;
    resultMyBombs.textContent = myStats.bombsSent;
    resultOppName.textContent = oppStats.name;
    resultOppScore.textContent = oppStats.score;
    resultOppCombo.textContent = oppStats.maxCombo;
    resultOppBombs.textContent = oppStats.bombsSent;

    rematchStatusText.textContent = '';
    rematchBtn.disabled = reason === 'opponent_disconnected' || reason === 'opponent_forfeit';
    rematchBtn.textContent = 'Rematch';
    openModalFade(versusResultMenu, true);
});

net.on('opponent_left', () => {
    if (!versusResultMenu.classList.contains('hidden')) {
        rematchBtn.disabled = true;
        rematchBtn.textContent = 'Opponent Left';
        rematchStatusText.textContent = 'Opponent left the room.';
    }
});

// ==================== UI LISTENERS ====================
playerNameInput.addEventListener('change', () => {
    const val = playerNameInput.value.trim().slice(0, 16);
    if (val && val !== generatedDefaultName) {
        localStorage.setItem('beatNinjaCustomName', val);
    } else if (!val) {
        localStorage.removeItem('beatNinjaCustomName');
        playerNameInput.value = generatedDefaultName;
    }
    net.send({ type: 'set_name', name: getPlayerName() });
});

soloModeBtn.addEventListener('click', () => {
    audio.ensureContext();
    previewingTrackId = null;
    buildSoloTrackList();
    showScreen('soloSelect');
});

soloSelectBackBtn.addEventListener('click', () => {
    previewingTrackId = null;
    audio.stopPreview(true);
    showScreen('start');
});

soloSelectSettingsBtn.addEventListener('click', () => {
    audio.ensureContext();
    openSoloSelectSettings();
});

if (customMapDropzone && customZipInput) {
    const openZipPicker = (e) => {
        if (e) e.stopPropagation();
        customZipInput.value = '';
        customZipInput.click();
    };

    customMapDropzone.addEventListener('click', openZipPicker);
    if (customZipBrowseBtn) {
        customZipBrowseBtn.addEventListener('click', openZipPicker);
    }
    if (findBeatSaverBtn) {
        findBeatSaverBtn.addEventListener('click', (e) => e.stopPropagation());
    }

    customZipInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleBeatSaverZipFiles(e.target.files);
        }
    });

    const setDragActive = (active) => {
        customMapDropzone.classList.toggle('border-blue-400', active);
        customMapDropzone.classList.toggle('bg-blue-950/40', active);
        customMapDropzone.classList.toggle('scale-[1.01]', active);
    };

    customMapDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        setDragActive(true);
    });
    customMapDropzone.addEventListener('dragleave', (e) => {
        if (!customMapDropzone.contains(e.relatedTarget)) {
            setDragActive(false);
        }
    });
    customMapDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        setDragActive(false);
        if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
            handleBeatSaverZipFiles(e.dataTransfer.files);
        }
    });
}

if (customNoteDensitySlider) {
    const applyDensity = (persist) => {
        const customMap = getEditingCustomMap();
        if (!customMap) return;
        const current = getCustomMapOptions(customMap);
        const norm = normalizeCustomMapOptions({
            noteDensity: Number(customNoteDensitySlider.value),
            diagonalAnyPct: current.diagonalAnyPct
        });
        customMap.customOptions = {
            noteDensity: norm.noteDensity,
            diagonalAnyPct: norm.diagonalAnyPct ?? DEFAULT_CUSTOM_MAP_OPTIONS.diagonalAnyPct
        };
        if (persist) saveCustomMap(customMap);
        renderCustomMapOptionsModal();
        buildSoloTrackList();
    };
    customNoteDensitySlider.addEventListener('input', () => applyDensity(false));
    customNoteDensitySlider.addEventListener('change', () => applyDensity(true));
}

if (customDiagonalSlider) {
    const applyDiagonal = (persist) => {
        const customMap = getEditingCustomMap();
        if (!customMap) return;
        const current = getCustomMapOptions(customMap);
        const norm = normalizeCustomMapOptions({
            noteDensity: current.noteDensity,
            diagonalAnyPct: Number(customDiagonalSlider.value)
        });
        customMap.customOptions = {
            noteDensity: norm.noteDensity,
            diagonalAnyPct: norm.diagonalAnyPct ?? DEFAULT_CUSTOM_MAP_OPTIONS.diagonalAnyPct
        };
        if (persist) saveCustomMap(customMap);
        renderCustomMapOptionsModal();
        buildSoloTrackList();
    };
    customDiagonalSlider.addEventListener('input', () => applyDiagonal(false));
    customDiagonalSlider.addEventListener('change', () => applyDiagonal(true));
}

if (customMapResetBtn) {
    customMapResetBtn.addEventListener('click', () => {
        const customMap = getEditingCustomMap();
        if (!customMap) return;
        customMap.customOptions = { ...DEFAULT_CUSTOM_MAP_OPTIONS };
        saveCustomMap(customMap);
        renderCustomMapOptionsModal();
        buildSoloTrackList();
    });
}

if (customMapOptionsDoneBtn) {
    customMapOptionsDoneBtn.addEventListener('click', closeCustomMapOptionsModal);
}
if (customMapOptionsCloseX) {
    customMapOptionsCloseX.addEventListener('click', closeCustomMapOptionsModal);
}
if (customMapOptionsModal) {
    customMapOptionsModal.addEventListener('click', (e) => {
        if (e.target === customMapOptionsModal) {
            closeCustomMapOptionsModal();
        }
    });
}
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (customMapOptionsModal && !customMapOptionsModal.classList.contains('hidden')) {
            closeCustomMapOptionsModal();
        }
        if (patchNotesPopup && !patchNotesPopup.classList.contains('hidden')) {
            patchNotesPopup.classList.add('hidden');
            if (patchNotesBtn) patchNotesBtn.setAttribute('aria-expanded', 'false');
        }
    }
});

if (patchNotesBtn && patchNotesPopup) {
    const closePatchNotes = () => {
        patchNotesPopup.classList.add('hidden');
        patchNotesBtn.setAttribute('aria-expanded', 'false');
    };

    patchNotesBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = patchNotesPopup.classList.contains('hidden');
        patchNotesPopup.classList.toggle('hidden', !isHidden);
        patchNotesBtn.setAttribute('aria-expanded', String(isHidden));
    });

    if (patchNotesCloseBtn) {
        patchNotesCloseBtn.addEventListener('click', closePatchNotes);
    }

    document.addEventListener('click', (e) => {
        if (!patchNotesPopup.classList.contains('hidden') && patchNotesWidget && !patchNotesWidget.contains(e.target)) {
            closePatchNotes();
        }
    });
}

versusModeBtn.addEventListener('click', () => {
    audio.ensureContext();
    if (!net.connected) net.connect();
    net.send({ type: 'set_name', name: getPlayerName() });
    showScreen('lobby');
});

lobbyBackBtn.addEventListener('click', () => {
    net.send({ type: 'cancel_match' });
    quickMatchSearching.classList.add('hidden');
    quickMatchIdle.classList.remove('hidden');
    showScreen('start');
});

if (modeQuickPlayBtn) {
    modeQuickPlayBtn.addEventListener('click', () => {
        if (selectedVersusMode === 'quick') return;
        selectedVersusMode = 'quick';
        updateLobbyModeButtons();
        // If currently searching in Infinite queue, switch queue cleanly
        if (!quickMatchSearching.classList.contains('hidden')) {
            net.send({ type: 'quick_match', name: getPlayerName(), gameMode: selectedVersusMode });
        }
    });
}

if (modeInfiniteBtn) {
    modeInfiniteBtn.addEventListener('click', () => {
        if (selectedVersusMode === 'infinite') return;
        selectedVersusMode = 'infinite';
        updateLobbyModeButtons();
        if (!quickMatchSearching.classList.contains('hidden')) {
            net.send({ type: 'quick_match', name: getPlayerName(), gameMode: selectedVersusMode });
        }
    });
}

if (roomModeQuickBtn) {
    roomModeQuickBtn.addEventListener('click', () => {
        if (roomModeQuickBtn.disabled) return;
        positionRoomModeThumb('quick', true);
        net.send({ type: 'set_room_mode', gameMode: 'quick' });
    });
}

if (roomModeInfiniteBtn) {
    roomModeInfiniteBtn.addEventListener('click', () => {
        if (roomModeInfiniteBtn.disabled) return;
        positionRoomModeThumb('infinite', true);
        net.send({ type: 'set_room_mode', gameMode: 'infinite' });
    });
}

quickMatchBtn.addEventListener('click', () => {
    if (!net.connected) {
        showLobbyError('Not connected to the server.');
        return;
    }
    net.send({ type: 'quick_match', name: getPlayerName(), gameMode: selectedVersusMode });
});

cancelMatchBtn.addEventListener('click', () => {
    net.send({ type: 'cancel_match' });
});

createRoomBtn.addEventListener('click', () => {
    if (!net.connected) { showLobbyError('Not connected to the server.'); return; }
    net.send({ type: 'create_room', name: getPlayerName(), gameMode: selectedVersusMode });
});

joinRoomBtn.addEventListener('click', () => {
    if (!net.connected) { showLobbyError('Not connected to the server.'); return; }
    const code = joinCodeInput.value.trim().toUpperCase();
    if (code.length < 4) { showLobbyError('Enter a 4-character room code.'); return; }
    net.send({ type: 'join_room', code, name: getPlayerName() });
});

joinCodeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoomBtn.click(); });

leaveRoomBtn.addEventListener('click', () => { net.send({ type: 'leave_room' }); });

copyInviteBtn.addEventListener('click', async () => {
    if (!currentRoom) return;
    const inviteUrl = new URL(window.location.href);
    inviteUrl.searchParams.set('room', currentRoom.code);
    const url = inviteUrl.toString();
    try {
        await navigator.clipboard.writeText(url);
        copyFeedback.textContent = 'Invite link copied!';
    } catch {
        copyFeedback.textContent = `Share code: ${currentRoom.code}`;
    }
});

readyToggleBtn.addEventListener('click', () => {
    net.send({ type: 'set_ready', ready: !myReady });
});

soloPauseBtn.addEventListener('click', pauseSolo);
resumeButton.addEventListener('click', resumeGameModal);

restartFromPauseButton.addEventListener('click', () => {
    closeModalFade(pauseMenu, {
        removeFlex: true,
        onComplete: () => {
            restartSoloCurrentTrack();
        }
    });
});

soloRestartBtn.addEventListener('click', restartSoloCurrentTrack);

soloBackMenuBtn.addEventListener('click', () => {
    morphSoloModalToStartMenu(soloGameOverMenu);
});

exitToMenuButton.addEventListener('click', () => {
    if (activeMode === 'versus') {
        net.send({ type: 'forfeit' });
        net.send({ type: 'leave_room' });
        morphVersusModalToLobby(pauseMenu);
    } else {
        morphSoloModalToStartMenu(pauseMenu);
    }
});

versusSettingsBtn.addEventListener('click', openVersusSettings);

rematchBtn.addEventListener('click', () => {
    rematchBtn.disabled = true;
    rematchBtn.textContent = 'Waiting for Opponent...';
    rematchStatusText.textContent = 'Rematch requested!';
    net.send({ type: 'rematch_request' });
});

versusLeaveAfterBtn.addEventListener('click', () => {
    net.send({ type: 'leave_room' });
    morphVersusModalToLobby(versusResultMenu);
});

volumeSlider.addEventListener('input', (e) => {
    audio.setVolume(Number(e.target.value) / 100);
});

sfxSwitch.addEventListener('change', (e) => {
    audio.setSfxEnabled(e.target.checked);
});

const onSoloBlockColorInput = () => {
    if (!blockColorLeftInput || !blockColorRightInput) return;
    applySoloBlockColors([blockColorLeftInput.value, blockColorRightInput.value]);
};
if (blockColorLeftInput) {
    blockColorLeftInput.addEventListener('input', onSoloBlockColorInput);
    blockColorLeftInput.addEventListener('change', onSoloBlockColorInput);
}
if (blockColorRightInput) {
    blockColorRightInput.addEventListener('input', onSoloBlockColorInput);
    blockColorRightInput.addEventListener('change', onSoloBlockColorInput);
}
if (blockColorsResetBtn) {
    blockColorsResetBtn.addEventListener('click', () => {
        applySoloBlockColors(null);
    });
}

window.addEventListener('resize', () => {
    if (isMenuMorphing) {
        clearMenuTransitionState();
        applyScreenImmediate(currentScreen);
    }
    resizeShowLightsCanvas();
    if (currentScreen === 'room' && currentRoom) {
        positionRoomModeThumb(currentRoom.gameMode === 'infinite' ? 'infinite' : 'quick', false);
    }
    if (activeMode === 'solo' || activeMode === 'menu') {
        soloBoard.resize();
    } else if (activeMode === 'versus') {
        localBoard.resize();
        remoteBoard.resize();
    }
});

// ==================== EPILEPSY POPUP, MENU VISUALIZER & SHOW LIGHTS ====================
const VIZ_BAR_COUNT = 24;
const EASTER_8BIT_TAPS = 10;
const vizLetterEls = [];
const vizLetterSmooth = [];
const vizBarEls = [];
const vizBarSmooth = new Array(VIZ_BAR_COUNT).fill(0);
let vizBassAvg = 0;
let vizTitlePunch = 0;
let logoEasterTapCount = 0;
let is8BitEasterActive = false;

function set8BitEasterEgg(enabled) {
    is8BitEasterActive = Boolean(enabled);
    if (menuLogoTrigger) {
        menuLogoTrigger.classList.toggle('easter-8bit', is8BitEasterActive);
    }
    audio.play8BitChime(is8BitEasterActive);
    audio.setSecretMenuMusic(is8BitEasterActive, true);
}

// Calm stage show lights emitting from bottom-left (blue) & bottom-right (red) across menu screens
const showLightsCtx = menuShowLightsCanvas ? menuShowLightsCanvas.getContext('2d') : null;
let showLightsW = 0;
let showLightsH = 0;
let showLightsTime = 0;
let showLightsWarmth = 0;

const SHOW_LIGHT_BEAMS = [
    // Bottom-left blue beams (angles in radians: -PI/2 is straight up, 0 is right)
    { side: 'left',  rgb: '59, 130, 246',  coreRgb: '147, 197, 253', baseAngle: -1.02, amp1: 0.34, speed1: 0.24, phase1: 0.2,  amp2: 0.14, speed2: 0.13, phase2: 1.4, spread: 0.15,  lenScale: 1.38, baseAlpha: 0.21 },
    { side: 'left',  rgb: '96, 165, 250',  coreRgb: '219, 234, 254', baseAngle: -0.78, amp1: 0.28, speed1: 0.33, phase1: 2.1,  amp2: 0.11, speed2: 0.18, phase2: 0.5, spread: 0.09,  lenScale: 1.32, baseAlpha: 0.19 },
    { side: 'left',  rgb: '129, 140, 248', coreRgb: '224, 231, 255', baseAngle: -1.24, amp1: 0.24, speed1: 0.40, phase1: 4.0,  amp2: 0.09, speed2: 0.22, phase2: 2.7, spread: 0.045, lenScale: 1.28, baseAlpha: 0.15 },
    // Bottom-right red beams (angles in radians: -PI/2 is straight up, -PI is left)
    { side: 'right', rgb: '239, 68, 68',   coreRgb: '252, 165, 165', baseAngle: -2.12, amp1: 0.34, speed1: 0.22, phase1: 1.7,  amp2: 0.14, speed2: 0.15, phase2: 3.1, spread: 0.15,  lenScale: 1.38, baseAlpha: 0.21 },
    { side: 'right', rgb: '248, 113, 113', coreRgb: '254, 226, 226', baseAngle: -2.36, amp1: 0.28, speed1: 0.31, phase1: 3.8,  amp2: 0.11, speed2: 0.16, phase2: 1.1, spread: 0.09,  lenScale: 1.32, baseAlpha: 0.19 },
    { side: 'right', rgb: '244, 63, 94',   coreRgb: '255, 228, 230', baseAngle: -1.90, amp1: 0.24, speed1: 0.38, phase1: 0.6,  amp2: 0.09, speed2: 0.21, phase2: 4.5, spread: 0.045, lenScale: 1.28, baseAlpha: 0.15 }
];

function resizeShowLightsCanvas() {
    if (!menuShowLightsCanvas || !showLightsCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(400, window.innerHeight);
    showLightsW = w;
    showLightsH = h;
    menuShowLightsCanvas.width = Math.floor(w * dpr);
    menuShowLightsCanvas.height = Math.floor(h * dpr);
    showLightsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function updateAndDrawShowLights(dtSec) {
    if (!showLightsCtx || showLightsW <= 0 || showLightsH <= 0) return;
    if (menuShowLightsBackdrop && menuShowLightsBackdrop.classList.contains('hidden')) return;

    const w = showLightsW;
    const h = showLightsH;
    const ctx = showLightsCtx;

    // Calm, steady sweeping motion with only ultra-gentle slow ambient breathing (no flashing/strobing)
    showLightsTime += dtSec;
    const viz = audio.getVisualizerData(VIZ_BAR_COUNT);
    const targetWarmth = Math.min(1, viz.overall * 0.85);
    showLightsWarmth += (targetWarmth - showLightsWarmth) * Math.min(1, dtSec * 1.4);

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const diag = Math.hypot(w, h);
    const t = showLightsTime;

    for (const beam of SHOW_LIGHT_BEAMS) {
        const isLeft = beam.side === 'left';
        const ox = isLeft ? -14 : w + 14;
        const oy = h + 14;

        const angle = beam.baseAngle
            + Math.sin(t * beam.speed1 + beam.phase1) * beam.amp1
            + Math.sin(t * beam.speed2 + beam.phase2) * beam.amp2;

        const breath = 0.5 + 0.5 * Math.sin(t * 0.55 + beam.phase1);
        const alpha = beam.baseAlpha + breath * 0.035 + showLightsWarmth * 0.06;

        const spread = beam.spread;
        const len = diag * beam.lenScale;
        const ex = ox + Math.cos(angle) * len;
        const ey = oy + Math.sin(angle) * len;

        const p1x = ox + Math.cos(angle - spread) * len;
        const p1y = oy + Math.sin(angle - spread) * len;
        const p2x = ox + Math.cos(angle + spread) * len;
        const p2y = oy + Math.sin(angle + spread) * len;

        // Outer soft volumetric spotlight cone
        const grad = ctx.createLinearGradient(ox, oy, ex, ey);
        grad.addColorStop(0, `rgba(${beam.coreRgb}, ${(alpha * 1.1).toFixed(3)})`);
        grad.addColorStop(0.28, `rgba(${beam.rgb}, ${(alpha * 0.72).toFixed(3)})`);
        grad.addColorStop(0.72, `rgba(${beam.rgb}, ${(alpha * 0.22).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${beam.rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.closePath();
        ctx.fill();

        // Soft inner core shaft
        const coreSpread = spread * 0.36;
        const c1x = ox + Math.cos(angle - coreSpread) * len;
        const c1y = oy + Math.sin(angle - coreSpread) * len;
        const c2x = ox + Math.cos(angle + coreSpread) * len;
        const c2y = oy + Math.sin(angle + coreSpread) * len;
        const coreAlpha = alpha * 0.5;

        const coreGrad = ctx.createLinearGradient(ox, oy, ex, ey);
        coreGrad.addColorStop(0, `rgba(${beam.coreRgb}, ${coreAlpha.toFixed(3)})`);
        coreGrad.addColorStop(0.45, `rgba(${beam.coreRgb}, ${(coreAlpha * 0.32).toFixed(3)})`);
        coreGrad.addColorStop(1, `rgba(${beam.rgb}, 0)`);

        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(c1x, c1y);
        ctx.lineTo(c2x, c2y);
        ctx.closePath();
        ctx.fill();
    }

    // Gentle steady bottom-corner stage fixture glows
    const cornerRadius = Math.max(180, Math.min(340, Math.min(w, h) * 0.36));
    const glowAlpha = 0.26 + showLightsWarmth * 0.08;

    const leftGlow = ctx.createRadialGradient(0, h, 4, 0, h, cornerRadius);
    leftGlow.addColorStop(0, `rgba(191, 219, 254, ${glowAlpha.toFixed(3)})`);
    leftGlow.addColorStop(0.32, `rgba(59, 130, 246, ${(glowAlpha * 0.55).toFixed(3)})`);
    leftGlow.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, h - cornerRadius * 1.2, cornerRadius * 1.2, cornerRadius * 1.2);

    const rightGlow = ctx.createRadialGradient(w, h, 4, w, h, cornerRadius);
    rightGlow.addColorStop(0, `rgba(254, 202, 202, ${glowAlpha.toFixed(3)})`);
    rightGlow.addColorStop(0.32, `rgba(239, 68, 68, ${(glowAlpha * 0.55).toFixed(3)})`);
    rightGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = rightGlow;
    ctx.fillRect(w - cornerRadius * 1.2, h - cornerRadius * 1.2, cornerRadius * 1.2, cornerRadius * 1.2);

    ctx.restore();
}

function initMenuVisualizer() {
    if (menuTitle) {
        const text = 'BeatNinja VS';
        // Smooth electric blue (#3b82f6) -> crimson red (#ef4444) gradient across all letters
        const letterColors = [
            '#3b82f6', '#4f7cf6', '#6675f5', '#7e6ef2', '#9666ec',
            '#ad5ee1', '#c457d0', '#d850b8', '#e64b98',
            '#ee4771', '#ef4444'
        ];
        menuTitle.innerHTML = '';
        let colorIdx = 0;
        for (const ch of text) {
            if (ch === ' ') {
                const spacer = document.createElement('span');
                spacer.className = 'inline-block w-3 sm:w-4';
                spacer.innerHTML = '&nbsp;';
                menuTitle.appendChild(spacer);
                continue;
            }
            const span = document.createElement('span');
            span.className = 'viz-letter';
            span.textContent = ch;
            span.style.color = letterColors[colorIdx] || '#ef4444';
            menuTitle.appendChild(span);
            vizLetterEls.push(span);
            vizLetterSmooth.push(0);
            colorIdx++;
        }
    }

    if (menuVizBars) {
        menuVizBars.innerHTML = '';
        for (let i = 0; i < VIZ_BAR_COUNT; i++) {
            const bar = document.createElement('div');
            bar.className = 'viz-bar';
            const t = i / (VIZ_BAR_COUNT - 1);
            // Smooth continuous gradient from electric blue (217deg) to crimson red (358deg)
            const hue = Math.round(217 + t * 141);
            bar.style.backgroundColor = `hsl(${hue}, 90%, 62%)`;
            bar.style.height = '3px';
            bar.style.opacity = '0.35';
            menuVizBars.appendChild(bar);
            vizBarEls.push(bar);
        }
    }

    if (menuLogoTrigger) {
        menuLogoTrigger.addEventListener('click', () => {
            logoEasterTapCount += 1;
            if (logoEasterTapCount >= EASTER_8BIT_TAPS) {
                logoEasterTapCount = 0;
                set8BitEasterEgg(!is8BitEasterActive);
            }
        });
    }
}

function updateMenuVisualizer(dtSec) {
    if (activeMode !== 'menu' || isMenuMorphing || startMenu.classList.contains('hidden')) return;

    const viz = audio.getVisualizerData(VIZ_BAR_COUNT);
    const decay = Math.min(1, dtSec * 14);

    // Rolling average bass for responsive beat-punch detection
    vizBassAvg = vizBassAvg * 0.88 + viz.bass * 0.12;
    const rawPunch = Math.min(1.2, Math.max(0, (viz.bass - vizBassAvg) * 3.4) + viz.bass * 0.5);
    if (rawPunch > vizTitlePunch) {
        vizTitlePunch = vizTitlePunch + (rawPunch - vizTitlePunch) * Math.min(1, dtSec * 28);
    } else {
        vizTitlePunch = vizTitlePunch + (rawPunch - vizTitlePunch) * Math.min(1, dtSec * 10);
    }

    if (menuTitle) {
        if (is8BitEasterActive) {
            const steppedScale = 1 + Math.round(vizTitlePunch * 3) * 0.03;
            menuTitle.style.transform = `scale(${steppedScale.toFixed(2)})`;
            menuTitle.style.filter = 'none';
        } else {
            const scale = 1 + vizTitlePunch * 0.11;
            const glowRadius = 10 + viz.bass * 26 + vizTitlePunch * 12;
            const glowAlpha = Math.min(0.85, 0.2 + viz.bass * 0.45 + vizTitlePunch * 0.25);
            menuTitle.style.transform = `scale(${scale.toFixed(4)})`;
            menuTitle.style.filter = `drop-shadow(0 0 ${glowRadius.toFixed(1)}px rgba(59, 130, 246, ${glowAlpha.toFixed(2)}))`;
        }
    }

    if (startMenuCard) {
        const cardGlow = Math.round(18 + viz.bass * 32);
        const cardAlpha = (0.08 + viz.bass * 0.18).toFixed(2);
        startMenuCard.style.boxShadow = `0 20px 50px rgba(0, 0, 0, 0.45), -14px 0 ${cardGlow}px rgba(59, 130, 246, ${cardAlpha}), 14px 0 ${cardGlow}px rgba(239, 68, 68, ${cardAlpha})`;
    }

    const letterCount = vizLetterEls.length;
    for (let i = 0; i < letterCount; i++) {
        const barIdx = Math.min(VIZ_BAR_COUNT - 1, Math.floor((i / Math.max(1, letterCount - 1)) * (VIZ_BAR_COUNT - 1)));
        const target = Math.min(1, viz.bars[barIdx] * 0.85 + vizTitlePunch * 0.35);
        vizLetterSmooth[i] += (target - vizLetterSmooth[i]) * (target > vizLetterSmooth[i] ? Math.min(1, dtSec * 26) : decay);
        const v = vizLetterSmooth[i];
        if (is8BitEasterActive) {
            const steppedLift = Math.round((v * 12) / 3) * 3;
            vizLetterEls[i].style.transform = `translateY(${-steppedLift}px)`;
        } else {
            const lift = v * 11;
            const stretchY = 1 + v * 0.16;
            vizLetterEls[i].style.transform = `translateY(${(-lift).toFixed(2)}px) scaleY(${stretchY.toFixed(3)})`;
        }
    }

    for (let i = 0; i < vizBarEls.length; i++) {
        const target = viz.bars[i] || 0;
        vizBarSmooth[i] += (target - vizBarSmooth[i]) * (target > vizBarSmooth[i] ? Math.min(1, dtSec * 30) : decay);
        const v = vizBarSmooth[i];
        if (is8BitEasterActive) {
            const steppedHeight = Math.max(4, Math.round((4 + v * 20) / 4) * 4);
            vizBarEls[i].style.height = `${steppedHeight}px`;
            vizBarEls[i].style.opacity = v > 0.1 ? '1' : '0.45';
        } else {
            vizBarEls[i].style.height = `${(3 + v * 17).toFixed(1)}px`;
            vizBarEls[i].style.opacity = `${(0.28 + v * 0.72).toFixed(2)}`;
        }
    }
}

function dismissEpilepsyOverlay() {
    if (epilepsyDismissed) return;
    epilepsyDismissed = true;
    audio.ensureContext();
    audio.connectAnalyser();
    if (activeMode === 'menu') {
        audio.startMenuMusic();
    }
    if (epilepsyOverlay) {
        epilepsyOverlay.classList.add('opacity-0', 'pointer-events-none');
        setTimeout(() => epilepsyOverlay.classList.add('hidden'), 300);
    }
    syncBmcWidgetVisibility();
}

if (epilepsyAcceptBtn) {
    epilepsyAcceptBtn.addEventListener('click', dismissEpilepsyOverlay);
}
window.addEventListener('keydown', (e) => {
    if (!epilepsyDismissed && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        dismissEpilepsyOverlay();
    }
});

// ==================== MAIN ANIMATION LOOP ====================
function gameLoop(now) {
    const dtSec = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (activeMode === 'solo' || activeMode === 'menu') {
        updateAndDrawShowLights(dtSec);
        soloBoard.update(dtSec);
        soloBoard.draw();
        if (activeMode === 'menu') {
            updateMenuVisualizer(dtSec);
        }
    } else if (activeMode === 'versus') {
        localBoard.update(dtSec);
        localBoard.draw();
        remoteBoard.update(dtSec);
        remoteBoard.draw();
        if (activeVersusMode === 'quick' && localBoard.state === 'playing' && localBoard.track && versusSpeedBadge) {
            const rem = Math.max(0, localBoard.track.duration - localBoard.songTime);
            const label = `⏱ ${formatClock(rem)}`;
            if (versusSpeedBadge.textContent !== label) {
                versusSpeedBadge.textContent = label;
            }
        }
    }

    requestAnimationFrame(gameLoop);
}

// ==================== INIT ====================
soloBoard.setCustomBlockColors(soloBlockColorsOverride);
syncSoloBlockColorsUI();
initMenuVisualizer();
resizeShowLightsCanvas();
updateLobbyModeButtons();
showScreen('start');
net.connect();
loadCustomMaps().then(maps => {
    customMaps = maps;
    if (currentScreen === 'soloSelect') {
        buildSoloTrackList();
    }
});
requestAnimationFrame(gameLoop);
