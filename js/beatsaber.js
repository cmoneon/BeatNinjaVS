// BeatSaver (.zip) importer, Beat Saber v2/v3/v4 beatmap converter, and IndexedDB storage
// Solo-mode exclusive custom songs for BeatNinja VS.

const DB_NAME = 'BeatNinjaCustomSongsDB';
const DB_VERSION = 1;
const STORE_NAME = 'maps';

// Beat Saber 4-column grid mapped cleanly onto BeatNinja's 600px reference width (BLOCK_SIZE = 80)
// Centers at 75, 225, 375, 525 -> aligns dead-center with 4-lane guide lines at any viewport width.
const BS_COLUMN_X = [35, 185, 335, 485];

// Global minimum gap (seconds) between ANY two consecutive playable notes across all lanes.
// Built-in BeatNinja VS tracks range from ~0.93s (Hard) to ~1.43s (Chill).
// Scaling by Beat Saber difficulty keeps custom maps rhythmic and mouse-playable
// instead of flooding the screen with 10+ simultaneous VR-speed blocks.
const DIFFICULTY_MIN_GLOBAL_GAP_SEC = {
    Easy: 1.0,
    Normal: 0.85,
    Hard: 0.68,
    Expert: 0.52,
    ExpertPlus: 0.36
};

// Minimum time gap between consecutive blocks in the same column so 80px blocks never touch/overlap
const MIN_SAME_LANE_GAP_SEC = 0.45;

const OPPOSITE_DIRECTION = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left'
};

// Natural non-robotic flip cadence for repetitive same-direction streaks:
// e.g. down×8 -> down, down, up, down, up, down, down, up
const STREAK_FLIP_PATTERN = [false, false, true, false, true];

// Life-gain heart spacing for custom Beat Saber charts (matches built-in tracks' ~30s cadence,
// tuned slightly more generously for dense Beat Saber patterns)
const HEART_FIRST_MIN_SEC = 14;
const HEART_INTERVAL_SEC = 26;
const HEART_SEARCH_WINDOW_SEC = 4.5;

// Fraction of Beat Saber diagonal notes converted to slice-any-way ('any') dot notes.
// The remainder become a cardinal arrow from one of the diagonal's two component directions
// (e.g. down-left -> down or left).
const DIFFICULTY_DIAGONAL_ANY_RATE = {
    Easy: 1.0,
    Normal: 1.0,
    Medium: 1.0,
    Hard: 0.7,
    Expert: 0.4,
    ExpertPlus: 0.1
};

const DIAGONAL_COMPONENTS = {
    'up-left': ['up', 'left'],
    'up-right': ['up', 'right'],
    'down-left': ['down', 'left'],
    'down-right': ['down', 'right']
};

// Beat Saber cut directions (diagonals are converted per-difficulty in sanitizeCustomNotes)
const BS_CUT_DIRECTIONS = {
    0: 'up',
    1: 'down',
    2: 'left',
    3: 'right',
    4: 'up-left',
    5: 'up-right',
    6: 'down-left',
    7: 'down-right',
    8: 'any'
};

const DIAGONAL_DIRECTIONS = new Set(['up-left', 'up-right', 'down-left', 'down-right']);

const DIFFICULTY_ACCENTS = {
    Easy: '#10b981',
    Normal: '#3b82f6',
    Hard: '#f59e0b',
    Expert: '#ef4444',
    ExpertPlus: '#a855f7'
};

const DIFFICULTY_ORDER = {
    Easy: 1,
    Normal: 3,
    Hard: 5,
    Expert: 7,
    ExpertPlus: 9
};

const CHARACTERISTIC_PRIORITY = {
    OneSaber: 0,
    NoArrows: 1,
    Standard: 2,
    Lightshow: 3,
    Lawless: 4
};

// ==================== ZERO-DEPENDENCY ZIP EXTRACTOR ====================
function findEndOfCentralDirectory(view) {
    const minOffset = Math.max(0, view.byteLength - 65557);
    for (let i = view.byteLength - 22; i >= minOffset; i--) {
        if (view.getUint32(i, true) === 0x06054b50) {
            return i;
        }
    }
    return -1;
}

async function inflateRawBytes(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
        throw new Error('Your browser does not support built-in ZIP decompression (DecompressionStream). Please update to a modern Chrome, Edge, or Firefox.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
    const outBuf = await new Response(stream).arrayBuffer();
    return new Uint8Array(outBuf);
}

/**
 * Extracts all files from a standard .zip ArrayBuffer into a Map<normalizedPath, Uint8Array>.
 */
export async function extractZipFiles(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    const eocdOffset = findEndOfCentralDirectory(view);

    if (eocdOffset === -1) {
        throw new Error('Invalid .zip file (missing ZIP directory header).');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const centralDirOffset = view.getUint32(eocdOffset + 16, true);

    if (totalEntries === 0xffff || centralDirOffset === 0xffffffff) {
        throw new Error('ZIP64 archives are not supported. Standard BeatSaver .zip files work best.');
    }

    const decoder = new TextDecoder('utf-8');
    const files = new Map();
    let offset = centralDirOffset;

    for (let i = 0; i < totalEntries; i++) {
        if (offset + 46 > view.byteLength || view.getUint32(offset, true) !== 0x02014b50) {
            break;
        }

        const compressionMethod = view.getUint16(offset + 10, true);
        const compressedSize = view.getUint32(offset + 20, true);
        const fileNameLen = view.getUint16(offset + 28, true);
        const extraLen = view.getUint16(offset + 30, true);
        const commentLen = view.getUint16(offset + 32, true);
        const localHeaderOffset = view.getUint32(offset + 42, true);

        const rawName = decoder.decode(bytes.subarray(offset + 46, offset + 46 + fileNameLen));
        offset += 46 + fileNameLen + extraLen + commentLen;

        const cleanName = rawName.replace(/\\/g, '/').replace(/^\.\//, '');
        if (!cleanName || cleanName.endsWith('/') || cleanName.startsWith('__MACOSX/')) {
            continue;
        }

        if (localHeaderOffset + 30 > view.byteLength || view.getUint32(localHeaderOffset, true) !== 0x04034b50) {
            continue;
        }

        const localNameLen = view.getUint16(localHeaderOffset + 26, true);
        const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
        const dataEnd = dataStart + compressedSize;

        if (dataEnd > bytes.byteLength) {
            continue;
        }

        const slice = bytes.subarray(dataStart, dataEnd);
        let fileData;
        if (compressionMethod === 0) {
            fileData = slice.slice();
        } else if (compressionMethod === 8) {
            fileData = await inflateRawBytes(slice);
        } else {
            continue;
        }

        files.set(cleanName, fileData);
    }

    return files;
}

// ==================== FILE LOOKUP HELPERS ====================
function findZipEntry(files, targetName, baseDir = '') {
    if (!targetName) return null;
    const normalizedTarget = targetName.replace(/\\/g, '/').replace(/^\.\//, '');
    const withBase = baseDir ? `${baseDir}/${normalizedTarget}` : normalizedTarget;
    const withBaseLower = withBase.toLowerCase();
    const targetLower = normalizedTarget.toLowerCase();
    const baseNameLower = normalizedTarget.split('/').pop().toLowerCase();

    // 1. Exact path match relative to Info.dat folder (case-insensitive)
    for (const [path, data] of files.entries()) {
        if (path.toLowerCase() === withBaseLower) {
            return { path, data };
        }
    }
    // 2. Exact match anywhere in archive
    for (const [path, data] of files.entries()) {
        if (path.toLowerCase() === targetLower) {
            return { path, data };
        }
    }
    // 3. Basename fallback
    for (const [path, data] of files.entries()) {
        if (path.split('/').pop().toLowerCase() === baseNameLower) {
            return { path, data };
        }
    }
    return null;
}

function decodeJsonBytes(uint8Array, filename = 'file') {
    const text = new TextDecoder('utf-8').decode(uint8Array).replace(/^\uFEFF/, '');
    try {
        return JSON.parse(text);
    } catch {
        throw new Error(`Failed to parse JSON in ${filename}.`);
    }
}

function getAudioMimeType(filename) {
    const ext = (filename || '').split('.').pop().toLowerCase();
    if (ext === 'egg' || ext === 'ogg') return 'audio/ogg';
    if (ext === 'mp3') return 'audio/mpeg';
    if (ext === 'wav') return 'audio/wav';
    if (ext === 'm4a' || ext === 'aac') return 'audio/mp4';
    return 'audio/ogg';
}

function getImageMimeType(filename) {
    const ext = (filename || '').split('.').pop().toLowerCase();
    if (ext === 'png') return 'image/png';
    if (ext === 'webp') return 'image/webp';
    return 'image/jpeg';
}

function probeAudioDuration(blob) {
    return new Promise((resolve) => {
        if (typeof Audio === 'undefined') {
            resolve(0);
            return;
        }
        const url = URL.createObjectURL(blob);
        const el = new Audio();
        let settled = false;

        const finish = (duration) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            el.src = '';
            URL.revokeObjectURL(url);
            resolve(Number.isFinite(duration) && duration > 0 ? duration : 0);
        };

        const timer = setTimeout(() => finish(0), 4000);
        el.addEventListener('loadedmetadata', () => finish(el.duration), { once: true });
        el.addEventListener('error', () => finish(0), { once: true });
        el.preload = 'metadata';
        el.src = url;
    });
}

// ==================== BEATMAP CONVERSION ====================
function buildBeatToTimeMapper(baseBpm, songTimeOffset = 0, bpmEvents = []) {
    const safeBaseBpm = Math.max(20, Number(baseBpm) || 120);
    const offset = Number(songTimeOffset) || 0;

    const validEvents = (Array.isArray(bpmEvents) ? bpmEvents : [])
        .filter(ev => Number.isFinite(ev?.b) && Number.isFinite(ev?.m) && ev.m > 0)
        .sort((a, b) => a.b - b.b);

    const segments = [{ beat: 0, bpm: safeBaseBpm, timeSec: offset }];

    for (const ev of validEvents) {
        const prev = segments[segments.length - 1];
        if (ev.b <= prev.beat) {
            prev.bpm = ev.m;
            continue;
        }
        const elapsed = ((ev.b - prev.beat) * 60) / prev.bpm;
        segments.push({
            beat: ev.b,
            bpm: ev.m,
            timeSec: prev.timeSec + elapsed
        });
    }

    return (beat) => {
        const b = Number(beat) || 0;
        let seg = segments[0];
        for (let i = 1; i < segments.length; i++) {
            if (segments[i].beat <= b) {
                seg = segments[i];
            } else {
                break;
            }
        }
        return seg.timeSec + ((b - seg.beat) * 60) / seg.bpm;
    };
}

function clampColumn(rawX) {
    const num = Number(rawX);
    if (!Number.isFinite(num)) return 1;
    return Math.max(0, Math.min(3, Math.round(num)));
}

function getMinGlobalGapSec(difficulty = 'Expert') {
    const normalized = difficulty === 'Expert+' ? 'ExpertPlus' : difficulty;
    return DIFFICULTY_MIN_GLOBAL_GAP_SEC[normalized] ?? DIFFICULTY_MIN_GLOBAL_GAP_SEC.Expert;
}

function getDiagonalAnyRate(difficulty = 'Expert') {
    const normalized = difficulty === 'Expert+' ? 'ExpertPlus' : difficulty;
    return DIFFICULTY_DIAGONAL_ANY_RATE[normalized] ?? DIFFICULTY_DIAGONAL_ANY_RATE.Expert;
}

export const DEFAULT_CUSTOM_MAP_OPTIONS = {
    noteDensity: 100,    // 25..250 (% of default pacing)
    diagonalAnyPct: 50   // 0..100 (% of diagonals converted to 'any'; 0 = all single-direction, 100 = all any-way)
};

export function normalizeCustomMapOptions(options = {}) {
    const rawDensity = Number(options?.noteDensity);
    const noteDensity = Number.isFinite(rawDensity)
        ? Math.max(25, Math.min(250, Math.round(rawDensity)))
        : DEFAULT_CUSTOM_MAP_OPTIONS.noteDensity;

    const rawDiagPct = options?.diagonalAnyPct !== undefined
        ? Number(options.diagonalAnyPct)
        : (options?.diagonalAnyRate !== undefined ? Number(options.diagonalAnyRate) * 100 : NaN);
    const diagonalAnyPct = Number.isFinite(rawDiagPct)
        ? Math.max(0, Math.min(100, Math.round(rawDiagPct)))
        : null;

    return {
        noteDensity,
        diagonalAnyPct,
        diagonalAnyRate: diagonalAnyPct === null ? null : diagonalAnyPct / 100
    };
}

/**
 * Normalizes a custom note list for comfortable 2D mouse play:
 * 1. Collapses simultaneous multi-note beats / 2-saber chords into 1 ergonomic block.
 * 2. Enforces a difficulty-scaled global pacing gap across all lanes (adjusted by user noteDensity)
 *    so fast VR streams stay rhythmic and mouse-playable.
 * 3. Converts Beat Saber diagonals using user diagonalAnyRate (or difficulty default), turning
 *    remaining diagonals into one of their two cardinal component arrows (e.g. down-left -> down or left).
 * 4. Breaks up repetitive same-direction streaks with opposite flips.
 * 5. Drops bombs that would collide too closely with kept notes.
 */
export function sanitizeCustomNotes(notes, difficulty = 'Expert', options = {}) {
    if (!Array.isArray(notes) || notes.length === 0) return [];

    const normalizedOpts = normalizeCustomMapOptions(options);
    const densityScale = normalizedOpts.noteDensity / 100;
    const baseGlobalGap = getMinGlobalGapSec(difficulty);
    const minGlobalGap = Math.max(0.14, baseGlobalGap / densityScale);
    const minSameLaneGap = densityScale > 1
        ? Math.max(0.30, MIN_SAME_LANE_GAP_SEC / densityScale, minGlobalGap)
        : Math.max(MIN_SAME_LANE_GAP_SEC, minGlobalGap);
    const diagonalAnyRate = normalizedOpts.diagonalAnyRate !== null
        ? normalizedOpts.diagonalAnyRate
        : getDiagonalAnyRate(difficulty);

    const sorted = notes
        .map(n => {
            const rawDiag = n.srcDir && DIAGONAL_DIRECTIONS.has(n.srcDir)
                ? n.srcDir
                : (DIAGONAL_DIRECTIONS.has(n.dir) ? n.dir : null);
            return rawDiag
                ? { ...n, dir: rawDiag, srcDir: rawDiag }
                : { ...n };
        })
        .sort((a, b) => (a.t - b.t) || (a.lane - b.lane));

    // Group simultaneous playable notes (within 50ms) into single beat clusters
    const playableClusters = [];
    for (const n of sorted) {
        if (n.type === 'bomb') continue;
        const lastCluster = playableClusters[playableClusters.length - 1];
        if (lastCluster && (n.t - lastCluster[0].t) < 0.05) {
            lastCluster.push(n);
        } else {
            playableClusters.push([n]);
        }
    }

    // Pass 1: pick at most 1 well-paced playable note per beat, respecting global & same-lane gaps
    const keptPlayable = [];
    let lastGlobalT = -Infinity;
    let lastLane = 1;
    const lastPlayableTimeByLane = new Map();

    for (const cluster of playableClusters) {
        const clusterT = cluster[0].t;
        if ((clusterT - lastGlobalT) < minGlobalGap) {
            continue;
        }

        // Filter candidates that also respect same-lane spacing
        const eligible = cluster.filter(n => {
            const prevLaneT = lastPlayableTimeByLane.get(n.lane);
            return prevLaneT === undefined || (n.t - prevLaneT) >= minSameLaneGap;
        });
        if (eligible.length === 0) continue;

        // Pick the single best block from this beat cluster:
        // preserve heart if already tagged, prefer blue (right saber) on 2-saber chords,
        // prefer closer lane for smoother mouse flow, and prefer cardinal over diagonal/dot on ties.
        let chosen = eligible[0];
        let bestScore = -Infinity;
        for (const cand of eligible) {
            const heartBonus = cand.type === 'heart' ? 100 : 0;
            const rightHandBonus = cand.c === 1 ? 2 : 0;
            const isCardinal = Boolean(cand.dir && OPPOSITE_DIRECTION[cand.dir]);
            const cardinalBonus = isCardinal ? 1 : 0;
            const distPenalty = Math.abs(cand.lane - lastLane) * 0.6;
            const score = heartBonus + rightHandBonus + cardinalBonus - distPenalty;
            if (score > bestScore) {
                bestScore = score;
                chosen = cand;
            }
        }

        keptPlayable.push(chosen);
        lastGlobalT = chosen.t;
        lastLane = chosen.lane;
        lastPlayableTimeByLane.set(chosen.lane, chosen.t);
    }

    // Resolve diagonal directions according to difficulty ratio (golden-ratio quasirandom
    // gives exact target ratios deterministically with natural spacing).
    let diagIndex = 0;
    let prevResolvedDir = null;
    for (const n of keptPlayable) {
        if (n.type !== 'normal') {
            prevResolvedDir = null;
            continue;
        }
        if (DIAGONAL_DIRECTIONS.has(n.dir)) {
            const components = DIAGONAL_COMPONENTS[n.dir];
            const phase = ((diagIndex + 1) * 0.61803398875) % 1;
            const becomesAny = diagonalAnyRate >= 1 || (diagonalAnyRate > 0 && phase < diagonalAnyRate);
            if (becomesAny) {
                n.dir = 'any';
            } else if (components) {
                const [c1, c2] = components;
                if (prevResolvedDir === c1) {
                    n.dir = c2;
                } else if (prevResolvedDir === c2) {
                    n.dir = c1;
                } else {
                    n.dir = ((diagIndex + n.lane) % 2 === 0) ? c1 : c2;
                }
            } else {
                n.dir = 'any';
            }
            diagIndex += 1;
        }
        prevResolvedDir = n.dir;
    }

    // Break up repetitive runs of identical cardinal directions (common when half-time pacing
    // lands on repeated downswings) by flipping some to their opposite direction.
    let runBaseDir = null;
    let runCount = 0;
    for (const n of keptPlayable) {
        if (n.type !== 'normal' || !OPPOSITE_DIRECTION[n.dir]) {
            runBaseDir = null;
            runCount = 0;
            continue;
        }
        if (n.dir === runBaseDir) {
            if (STREAK_FLIP_PATTERN[runCount % STREAK_FLIP_PATTERN.length]) {
                n.dir = OPPOSITE_DIRECTION[runBaseDir];
            }
            runCount += 1;
        } else {
            runBaseDir = n.dir;
            runCount = 1;
        }
    }

    // Pass 2: keep bombs only when clearly separated from playable notes and other bombs
    const keptBombs = [];
    let lastBombGlobalT = -Infinity;
    const bombClearanceSameLane = densityScale > 1
        ? Math.max(0.38, minSameLaneGap + 0.08)
        : Math.max(0.55, minGlobalGap);
    const bombClearanceAnyLane = densityScale > 1
        ? Math.max(0.16, 0.28 / densityScale)
        : 0.28;

    for (const n of sorted) {
        if (n.type !== 'bomb') continue;
        if ((n.t - lastBombGlobalT) < 0.75) continue;

        const tooClose = keptPlayable.some(pn => {
            const dt = Math.abs(pn.t - n.t);
            if (pn.lane === n.lane) return dt < bombClearanceSameLane;
            return dt < bombClearanceAnyLane;
        });
        if (tooClose) continue;

        lastBombGlobalT = n.t;
        keptBombs.push(n);
    }

    const merged = keptPlayable.concat(keptBombs);
    merged.sort((a, b) => (a.t - b.t) || (a.lane - b.lane));
    return merged;
}

/**
 * Deterministically converts a spaced subset of normal notes into life-gain ('heart') notes,
 * preferring solo notes with breathing room so double-slice pairs stay intact.
 */
export function applyHeartNotes(notes) {
    if (!Array.isArray(notes) || notes.length === 0) return notes;

    // Already contains heart notes -> return as-is
    if (notes.some(n => n.type === 'heart')) {
        return notes;
    }

    const cloned = notes.map(n => ({ ...n }));
    const normalIndices = [];
    for (let i = 0; i < cloned.length; i++) {
        if (cloned[i].type === 'normal') normalIndices.push(i);
    }
    if (normalIndices.length < 8) return cloned;

    const lastNormalTime = cloned[normalIndices[normalIndices.length - 1]].t;
    let nextHeartTime = Math.min(HEART_FIRST_MIN_SEC, Math.max(4, lastNormalTime * 0.14));

    const isSoloAt = (idxPos) => {
        const curT = cloned[normalIndices[idxPos]].t;
        const prevGap = idxPos > 0 ? curT - cloned[normalIndices[idxPos - 1]].t : 99;
        const nextGap = idxPos < normalIndices.length - 1 ? cloned[normalIndices[idxPos + 1]].t - curT : 99;
        return prevGap > 0.06 && nextGap > 0.06;
    };

    const isolationScore = (idxPos) => {
        const n = cloned[normalIndices[idxPos]];
        const prevGap = idxPos > 0 ? n.t - cloned[normalIndices[idxPos - 1]].t : 2.0;
        const nextGap = idxPos < normalIndices.length - 1 ? cloned[normalIndices[idxPos + 1]].t - n.t : 2.0;
        const soloBonus = isSoloAt(idxPos) ? 10 : 0;
        const dotBonus = n.dir === 'any' ? 2.5 : 0;
        return soloBonus + dotBonus + Math.min(2.0, prevGap) + Math.min(2.0, nextGap);
    };

    let cursor = 0;
    while (cursor < normalIndices.length) {
        while (cursor < normalIndices.length && cloned[normalIndices[cursor]].t < nextHeartTime) {
            cursor++;
        }
        if (cursor >= normalIndices.length) break;

        // Avoid placing a heart on the very last ~4 seconds of a song when possible
        if (cloned[normalIndices[cursor]].t > lastNormalTime - 3.5 && lastNormalTime > 30) {
            break;
        }

        const windowEnd = cloned[normalIndices[cursor]].t + HEART_SEARCH_WINDOW_SEC;
        let bestPos = cursor;
        let bestScore = -1;

        for (let p = cursor; p < normalIndices.length; p++) {
            const nt = cloned[normalIndices[p]].t;
            if (nt > windowEnd) break;
            if (nt > lastNormalTime - 2.5 && lastNormalTime > 30) break;
            const score = isolationScore(p);
            if (score > bestScore) {
                bestScore = score;
                bestPos = p;
            }
        }

        const chosenIdx = normalIndices[bestPos];
        cloned[chosenIdx] = {
            ...cloned[chosenIdx],
            type: 'heart',
            dir: null,
            c: 0
        };

        nextHeartTime = cloned[chosenIdx].t + HEART_INTERVAL_SEC;
        cursor = bestPos + 1;
    }

    return cloned;
}

/**
 * Converts a Beat Saber v2, v3, or v4 difficulty JSON object into BeatNinja VS notes.
 * Vertical stacks in the same column at the same beat are compressed into a single block,
 * and spaced notes are converted into life-gain heart notes.
 */
export function convertBeatSaberChart(chartJson, baseBpm, songTimeOffset = 0, difficulty = 'Expert', options = {}) {
    const rawColorNotes = [];
    const rawBombNotes = [];
    let bpmEvents = [];

    const v3OrV4Version = typeof chartJson.version === 'string' ? chartJson.version : '';

    if (v3OrV4Version.startsWith('4.') && Array.isArray(chartJson.colorNotesData)) {
        // Beat Saber v4 format (omitted numeric fields default to 0)
        const noteMeta = chartJson.colorNotesData || [];
        for (const n of chartJson.colorNotes || []) {
            const d = noteMeta[n.i ?? 0];
            if (!d) continue;
            rawColorNotes.push({
                b: n.b ?? 0,
                x: d.x ?? 0,
                y: d.y ?? 0,
                c: d.c ?? 0,
                d: d.d ?? 0
            });
        }
        const bombMeta = chartJson.bombNotesData || [];
        for (const bm of chartJson.bombNotes || []) {
            const d = bombMeta[bm.i ?? 0];
            if (!d) continue;
            rawBombNotes.push({
                b: bm.b ?? 0,
                x: d.x ?? 0,
                y: d.y ?? 0
            });
        }
    } else if (Array.isArray(chartJson.colorNotes) || v3OrV4Version.startsWith('3.')) {
        // Beat Saber v3 format (e.g. 3.0.0 - 3.3.0; omitted numeric fields default to 0)
        bpmEvents = chartJson.bpmEvents || [];
        for (const n of chartJson.colorNotes || []) {
            rawColorNotes.push({
                b: n.b ?? 0,
                x: n.x ?? 0,
                y: n.y ?? 0,
                c: n.c ?? 0,
                d: n.d ?? 0
            });
        }
        for (const bm of chartJson.bombNotes || []) {
            rawBombNotes.push({
                b: bm.b ?? 0,
                x: bm.x ?? 0,
                y: bm.y ?? 0
            });
        }
    } else if (Array.isArray(chartJson._notes)) {
        // Beat Saber v2 format
        for (const n of chartJson._notes) {
            if (n._type === 0 || n._type === 1) {
                rawColorNotes.push({
                    b: n._time,
                    x: n._lineIndex,
                    y: n._lineLayer ?? 0,
                    c: n._type,
                    d: n._cutDirection ?? 8
                });
            } else if (n._type === 3) {
                rawBombNotes.push({
                    b: n._time,
                    x: n._lineIndex,
                    y: n._lineLayer ?? 0
                });
            }
        }
    }

    const beatToTime = buildBeatToTimeMapper(baseBpm, songTimeOffset, bpmEvents);

    // Compress vertical stacks sharing the same (beat, column) into one block
    const colorStackMap = new Map();
    let compressedStacks = 0;

    for (const raw of rawColorNotes) {
        if (!Number.isFinite(raw.b)) continue;
        const col = clampColumn(raw.x);
        const beatBucket = Math.round(raw.b * 64);
        const key = `${beatBucket}:${col}`;
        const existing = colorStackMap.get(key);

        if (!existing) {
            colorStackMap.set(key, raw);
        } else {
            compressedStacks += 1;
            // Prefer a cardinal directional note over a diagonal/dot note if mixed in the same vertical stack,
            // otherwise prefer the lower y row for deterministic output.
            const existingIsCardinal = Boolean(OPPOSITE_DIRECTION[BS_CUT_DIRECTIONS[existing.d]]);
            const candidateIsCardinal = Boolean(OPPOSITE_DIRECTION[BS_CUT_DIRECTIONS[raw.d]]);
            if (!existingIsCardinal && candidateIsCardinal) {
                colorStackMap.set(key, raw);
            } else if (existingIsCardinal === candidateIsCardinal && (raw.y ?? 0) < (existing.y ?? 0)) {
                colorStackMap.set(key, raw);
            }
        }
    }

    const notes = [];
    for (const raw of colorStackMap.values()) {
        const col = clampColumn(raw.x);
        const t = Number(Math.max(0, beatToTime(raw.b)).toFixed(3));
        const dir = BS_CUT_DIRECTIONS[raw.d] || 'any';
        const colorIdx = raw.c === 0 ? 0 : 1;

        const noteObj = {
            t,
            lane: col,
            x: BS_COLUMN_X[col],
            type: 'normal',
            dir,
            c: colorIdx
        };
        if (DIAGONAL_DIRECTIONS.has(dir)) {
            noteObj.srcDir = dir;
        }
        notes.push(noteObj);
    }

    // Compress vertical bomb stacks and skip bombs overlapping a color note in the same (beat, column)
    const bombStackMap = new Map();
    for (const raw of rawBombNotes) {
        if (!Number.isFinite(raw.b)) continue;
        const col = clampColumn(raw.x);
        const beatBucket = Math.round(raw.b * 64);
        const key = `${beatBucket}:${col}`;
        if (colorStackMap.has(key) || bombStackMap.has(key)) continue;
        bombStackMap.set(key, raw);
    }

    for (const raw of bombStackMap.values()) {
        const col = clampColumn(raw.x);
        const t = Number(Math.max(0, beatToTime(raw.b)).toFixed(3));
        notes.push({
            t,
            lane: col,
            x: BS_COLUMN_X[col],
            type: 'bomb',
            dir: null,
            c: 0
        });
    }

    notes.sort((a, b) => (a.t - b.t) || (a.lane - b.lane));

    const spacedNotes = sanitizeCustomNotes(notes, difficulty, options);
    const finalNotes = applyHeartNotes(spacedNotes);
    const noteCount = finalNotes.filter(n => n.type === 'normal').length;
    const bombCount = finalNotes.filter(n => n.type === 'bomb').length;
    const heartCount = finalNotes.filter(n => n.type === 'heart').length;
    const lastNoteTime = finalNotes.length > 0 ? finalNotes[finalNotes.length - 1].t : 0;

    return {
        rawNotes: notes,
        notes: finalNotes,
        noteCount,
        bombCount,
        heartCount,
        compressedStacks,
        lastNoteTime
    };
}

const DEFAULT_LEFT_BLOCK_COLOR = '#ef4444';
const DEFAULT_RIGHT_BLOCK_COLOR = '#3b82f6';

export function parseBeatSaberColorToHex(raw) {
    if (!raw) return null;

    if (typeof raw === 'string') {
        const cleaned = raw.trim().replace(/^#/, '');
        if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(cleaned)) {
            return `#${cleaned.slice(0, 6).toLowerCase()}`;
        }
        if (/^[0-9a-fA-F]{3,4}$/.test(cleaned)) {
            const [r, g, b] = cleaned;
            return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
        }
        return null;
    }

    let r;
    let g;
    let b;
    if (Array.isArray(raw) && raw.length >= 3) {
        r = Number(raw[0]);
        g = Number(raw[1]);
        b = Number(raw[2]);
    } else if (typeof raw === 'object') {
        r = Number(raw.r ?? raw.R);
        g = Number(raw.g ?? raw.G);
        b = Number(raw.b ?? raw.B);
    } else {
        return null;
    }

    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
        return null;
    }

    const maxVal = Math.max(r, g, b);
    const isByteScale = maxVal > 2 && Number.isInteger(r) && Number.isInteger(g) && Number.isInteger(b);
    const toByte = (v) => {
        const scaled = isByteScale ? v : v * 255;
        return Math.max(0, Math.min(255, Math.round(scaled)));
    };

    const hex = [toByte(r), toByte(g), toByte(b)]
        .map(v => v.toString(16).padStart(2, '0'))
        .join('');
    return `#${hex}`;
}

function extractDifficultyBlockColors(infoJson, diffRaw, isV4) {
    let leftHex = null;
    let rightHex = null;

    const applyPair = (leftRaw, rightRaw) => {
        if (!leftHex) leftHex = parseBeatSaberColorToHex(leftRaw);
        if (!rightHex) rightHex = parseBeatSaberColorToHex(rightRaw);
    };

    if (isV4) {
        // 1. Per-difficulty customData (Chroma / SongCore)
        const dcd = diffRaw?.customData || diffRaw?._customData;
        if (dcd) {
            applyPair(dcd._colorLeft ?? dcd.colorLeft, dcd._colorRight ?? dcd.colorRight);
        }

        // 2. Official Beat Saber v4 colorSchemes
        if ((!leftHex || !rightHex) && Array.isArray(infoJson?.colorSchemes)) {
            let scheme = null;
            if (typeof diffRaw?.colorSchemeName === 'string' && diffRaw.colorSchemeName) {
                scheme = infoJson.colorSchemes.find(s => s?.colorSchemeName === diffRaw.colorSchemeName) || null;
            }
            if (!scheme) {
                const idx = diffRaw?.colorSchemeIndex ?? diffRaw?.beatmapColorSchemeIdx;
                if (Number.isInteger(idx) && idx >= 0 && idx < infoJson.colorSchemes.length) {
                    scheme = infoJson.colorSchemes[idx];
                }
            }
            if (scheme && scheme.useOverride !== false) {
                const cs = scheme.colorScheme || scheme;
                applyPair(cs.saberAColor, cs.saberBColor);
            }
        }

        // 3. Top-level Info.dat customData fallback
        const icd = infoJson?.customData || infoJson?._customData;
        if ((!leftHex || !rightHex) && icd) {
            applyPair(icd._colorLeft ?? icd.colorLeft, icd._colorRight ?? icd.colorRight);
        }
    } else {
        // 1. Per-difficulty _customData (SongCore / Chroma — very common on BeatSaver)
        const dcd = diffRaw?._customData || diffRaw?.customData;
        if (dcd) {
            applyPair(dcd._colorLeft ?? dcd.colorLeft, dcd._colorRight ?? dcd.colorRight);
        }

        // 2. Official Beat Saber v3 _colorSchemes
        if ((!leftHex || !rightHex) && Array.isArray(infoJson?._colorSchemes)) {
            const idx = diffRaw?._beatmapColorSchemeIdx ?? diffRaw?._colorSchemeIdx;
            if (Number.isInteger(idx) && idx >= 0 && idx < infoJson._colorSchemes.length) {
                const entry = infoJson._colorSchemes[idx];
                if (entry && entry.useOverride !== false) {
                    const cs = entry.colorScheme || entry;
                    applyPair(cs.saberAColor, cs.saberBColor);
                }
            }
        }

        // 3. Top-level Info.dat _customData fallback
        const icd = infoJson?._customData || infoJson?.customData;
        if ((!leftHex || !rightHex) && icd) {
            applyPair(icd._colorLeft ?? icd.colorLeft, icd._colorRight ?? icd.colorRight);
        }
    }

    if (!leftHex && !rightHex) return null;
    return [leftHex || DEFAULT_LEFT_BLOCK_COLOR, rightHex || DEFAULT_RIGHT_BLOCK_COLOR];
}

export function parseInfoDat(infoJson) {
    // Beat Saber v4 Info.dat
    if (typeof infoJson.version === 'string' && infoJson.version.startsWith('4.')) {
        const song = infoJson.song || {};
        const audio = infoJson.audio || {};
        const diffs = (infoJson.difficultyBeatmaps || []).map(d => ({
            characteristic: d.characteristic || 'Standard',
            difficulty: d.difficulty || 'Expert',
            difficultyRank: DIFFICULTY_ORDER[d.difficulty] || 5,
            filename: d.beatmapDataFilename,
            customLabel: d.customData?.difficultyLabel || '',
            blockColors: extractDifficultyBlockColors(infoJson, d, true)
        }));

        const mappers = diffs.length > 0 && Array.isArray(infoJson.difficultyBeatmaps?.[0]?.beatmapAuthors?.mappers)
            ? infoJson.difficultyBeatmaps[0].beatmapAuthors.mappers.join(', ')
            : '';

        return {
            title: (song.title || 'Untitled Custom Map').trim(),
            subTitle: (song.subTitle || '').trim(),
            artist: (song.author || 'Unknown Artist').trim(),
            mapper: mappers || 'Custom Mapper',
            bpm: Math.round(Number(audio.bpm) || 120),
            exactBpm: Number(audio.bpm) || 120,
            songTimeOffset: 0,
            previewStartTime: Number(audio.previewStartTime) || 22,
            songFilename: audio.songFilename || '',
            coverFilename: infoJson.coverImageFilename || '',
            difficulties: diffs
        };
    }

    // Beat Saber v2 / v3 Info.dat (most common on BeatSaver)
    const diffs = [];
    for (const set of infoJson._difficultyBeatmapSets || []) {
        const characteristic = set._beatmapCharacteristicName || 'Standard';
        for (const d of set._difficultyBeatmaps || []) {
            diffs.push({
                characteristic,
                difficulty: d._difficulty || 'Expert',
                difficultyRank: Number(d._difficultyRank) || DIFFICULTY_ORDER[d._difficulty] || 5,
                filename: d._beatmapFilename,
                customLabel: d._customData?._difficultyLabel || '',
                blockColors: extractDifficultyBlockColors(infoJson, d, false)
            });
        }
    }

    return {
        title: (infoJson._songName || 'Untitled Custom Map').trim(),
        subTitle: (infoJson._songSubName || '').trim(),
        artist: (infoJson._songAuthorName || 'Unknown Artist').trim(),
        mapper: (infoJson._levelAuthorName || 'Custom Mapper').trim(),
        bpm: Math.round(Number(infoJson._beatsPerMinute) || 120),
        exactBpm: Number(infoJson._beatsPerMinute) || 120,
        songTimeOffset: Number(infoJson._songTimeOffset) || 0,
        previewStartTime: Number(infoJson._previewStartTime) || 22,
        songFilename: infoJson._songFilename || '',
        coverFilename: infoJson._coverImageFilename || '',
        difficulties: diffs
    };
}

function makeSlug(str) {
    return (str || 'custom')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 36) || 'custom';
}

export function formatDifficultyLabel(diff) {
    return diff === 'ExpertPlus' ? 'Expert+' : diff;
}

/**
 * Parses a BeatSaver .zip File/Blob into a storable custom map record ready for IndexedDB.
 */
export async function parseBeatSaverZip(file) {
    const buffer = await file.arrayBuffer();
    const files = await extractZipFiles(buffer);

    if (files.size === 0) {
        throw new Error('This .zip archive appears to be empty.');
    }

    // Locate Info.dat (case-insensitive, supports top-level folder inside zip)
    let infoEntry = null;
    for (const [path, data] of files.entries()) {
        if (path.split('/').pop().toLowerCase() === 'info.dat') {
            infoEntry = { path, data };
            break;
        }
    }

    if (!infoEntry) {
        throw new Error('Could not find Info.dat inside the .zip. Make sure it is a BeatSaver custom map archive.');
    }

    const slashIdx = infoEntry.path.lastIndexOf('/');
    const baseDir = slashIdx >= 0 ? infoEntry.path.slice(0, slashIdx) : '';
    const infoJson = decodeJsonBytes(infoEntry.data, 'Info.dat');
    const meta = parseInfoDat(infoJson);

    // Find audio file (.egg / .ogg / .mp3 / .wav)
    let audioEntry = findZipEntry(files, meta.songFilename, baseDir);
    if (!audioEntry) {
        for (const [path, data] of files.entries()) {
            if (/\.(egg|ogg|mp3|wav)$/i.test(path)) {
                audioEntry = { path, data };
                break;
            }
        }
    }
    if (!audioEntry) {
        throw new Error(`Could not find song audio file (${meta.songFilename || '.egg/.ogg'}) inside the .zip.`);
    }

    const audioMime = getAudioMimeType(audioEntry.path);
    const audioBlob = new Blob([audioEntry.data], { type: audioMime });

    // Optional cover art
    let coverBlob = null;
    if (meta.coverFilename) {
        const coverEntry = findZipEntry(files, meta.coverFilename, baseDir);
        if (coverEntry) {
            coverBlob = new Blob([coverEntry.data], { type: getImageMimeType(coverEntry.path) });
        }
    }

    // Parse all available difficulty beatmaps
    const parsedDifficulties = [];
    for (const diff of meta.difficulties) {
        if (!diff.filename) continue;
        const chartEntry = findZipEntry(files, diff.filename, baseDir);
        if (!chartEntry) continue;

        let chartJson;
        try {
            chartJson = decodeJsonBytes(chartEntry.data, diff.filename);
        } catch {
            continue;
        }

        const converted = convertBeatSaberChart(chartJson, meta.exactBpm, meta.songTimeOffset, diff.difficulty);
        if (converted.noteCount === 0) continue;

        let blockColors = diff.blockColors || null;
        if (!blockColors) {
            const ccd = chartJson?._customData || chartJson?.customData;
            if (ccd) {
                const lHex = parseBeatSaberColorToHex(ccd._colorLeft ?? ccd.colorLeft);
                const rHex = parseBeatSaberColorToHex(ccd._colorRight ?? ccd.colorRight);
                if (lHex || rHex) {
                    blockColors = [lHex || DEFAULT_LEFT_BLOCK_COLOR, rHex || DEFAULT_RIGHT_BLOCK_COLOR];
                }
            }
        }

        const key = `${diff.characteristic}:${diff.difficulty}`;
        parsedDifficulties.push({
            key,
            characteristic: diff.characteristic,
            difficulty: diff.difficulty,
            difficultyRank: diff.difficultyRank,
            customLabel: diff.customLabel,
            accent: DIFFICULTY_ACCENTS[diff.difficulty] || '#38bdf8',
            blockColors,
            noteCount: converted.noteCount,
            bombCount: converted.bombCount,
            heartCount: converted.heartCount,
            compressedStacks: converted.compressedStacks,
            lastNoteTime: converted.lastNoteTime,
            rawNotes: converted.rawNotes,
            notes: converted.notes
        });
    }

    if (parsedDifficulties.length === 0) {
        throw new Error('No playable Beat Saber difficulty charts were found in this .zip.');
    }

    // Sort: OneSaber first (native to BeatNinja), then NoArrows, then Standard; then by difficulty rank
    parsedDifficulties.sort((a, b) => {
        const pa = CHARACTERISTIC_PRIORITY[a.characteristic] ?? 10;
        const pb = CHARACTERISTIC_PRIORITY[b.characteristic] ?? 10;
        if (pa !== pb) return pa - pb;
        return a.difficultyRank - b.difficultyRank;
    });

    const probedDuration = await probeAudioDuration(audioBlob);
    const maxChartEnd = Math.max(...parsedDifficulties.map(d => d.lastNoteTime || 0));
    const duration = Number((probedDuration > 0 ? probedDuration : maxChartEnd + 4).toFixed(2));

    const mapId = `custom-${makeSlug(meta.title)}-${Date.now().toString(36)}`;

    return {
        id: mapId,
        title: meta.title,
        artist: meta.artist,
        mapper: meta.mapper,
        bpm: meta.bpm,
        duration,
        previewStartTime: meta.previewStartTime,
        audioBlob,
        coverBlob,
        difficulties: parsedDifficulties,
        selectedDifficultyKey: parsedDifficulties[0].key,
        customOptions: { ...DEFAULT_CUSTOM_MAP_OPTIONS },
        addedAt: Date.now()
    };
}

/**
 * Converts a hydrated custom map (with audioUrl / coverUrl) into the exact track object
 * expected by BeatNinjaBoard and AudioController.
 */
export function buildPlayableCustomTrack(customMap, difficultyKey = null, options = null) {
    const chosenKey = difficultyKey || customMap.selectedDifficultyKey;
    const diff = customMap.difficulties.find(d => d.key === chosenKey) || customMap.difficulties[0];
    const effectiveOptions = options || customMap.customOptions || DEFAULT_CUSTOM_MAP_OPTIONS;

    // Prefer full pre-filtered rawNotes so the player can freely scale density up or down
    // and adjust diagonal block conversion live without re-importing.
    const sourceNotes = Array.isArray(diff.rawNotes) && diff.rawNotes.length > 0
        ? diff.rawNotes
        : diff.notes;
    const notesWithHearts = applyHeartNotes(sanitizeCustomNotes(sourceNotes, diff.difficulty, effectiveOptions));
    const noteCount = notesWithHearts.filter(n => n.type === 'normal').length;
    const bombCount = notesWithHearts.filter(n => n.type === 'bomb').length;
    const heartCount = notesWithHearts.filter(n => n.type === 'heart').length;

    return {
        id: `${customMap.id}:${diff.key}`,
        customMapId: customMap.id,
        isCustom: true,
        lanes: 4,
        title: customMap.title,
        artist: customMap.artist,
        mapper: customMap.mapper,
        src: customMap.audioUrl,
        coverUrl: customMap.coverUrl || null,
        duration: customMap.duration,
        previewStartTime: customMap.previewStartTime ?? 22,
        bpm: customMap.bpm,
        difficulty: formatDifficultyLabel(diff.difficulty),
        characteristic: diff.characteristic,
        customLabel: diff.customLabel || '',
        accent: diff.accent,
        blockColors: Array.isArray(diff.blockColors) && diff.blockColors.length === 2
            ? [diff.blockColors[0], diff.blockColors[1]]
            : null,
        noteCount,
        bombCount,
        heartCount,
        notes: notesWithHearts
    };
}

// ==================== INDEXEDDB STORAGE ====================
function openCustomDb() {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB unavailable'));
            return;
        }
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

export function hydrateCustomMap(record) {
    return {
        ...record,
        audioUrl: record.audioBlob ? URL.createObjectURL(record.audioBlob) : '',
        coverUrl: record.coverBlob ? URL.createObjectURL(record.coverBlob) : null
    };
}

export function revokeCustomMapUrls(hydratedMap) {
    if (!hydratedMap) return;
    if (hydratedMap.audioUrl) {
        try { URL.revokeObjectURL(hydratedMap.audioUrl); } catch {}
    }
    if (hydratedMap.coverUrl) {
        try { URL.revokeObjectURL(hydratedMap.coverUrl); } catch {}
    }
}

function stripRuntimeUrls(record) {
    const clone = { ...record };
    delete clone.audioUrl;
    delete clone.coverUrl;
    return clone;
}

export async function loadCustomMaps() {
    try {
        const db = await openCustomDb();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const req = store.getAll();
            req.onsuccess = () => {
                const rows = Array.isArray(req.result) ? req.result : [];
                rows.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
                resolve(rows.map(hydrateCustomMap));
            };
            req.onerror = () => reject(req.error);
        });
    } catch {
        return [];
    }
}

export async function saveCustomMap(record) {
    try {
        const db = await openCustomDb();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(stripRuntimeUrls(record));
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch {
        // Non-fatal: map still works for the current session in memory
    }
}

export async function deleteCustomMap(id) {
    try {
        const db = await openCustomDb();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch {
        // Ignore storage errors
    }
}
