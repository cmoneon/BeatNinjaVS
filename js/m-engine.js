export const VERSUS_WIDTH = 600;
export const VERSUS_HEIGHT = 800;

const BLOCK_SIZE = 80;
const DIRECTIONS = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right', 'any'];
const DIRECTION_ANGLES = {
    up: -Math.PI / 2,
    down: Math.PI / 2,
    left: Math.PI,
    right: 0,
    'up-left': (-3 * Math.PI) / 4,
    'up-right': -Math.PI / 4,
    'down-left': (3 * Math.PI) / 4,
    'down-right': Math.PI / 4
};
const NET_DIR_TO_CODE = {
    up: 'u',
    down: 'd',
    left: 'l',
    right: 'r',
    'up-left': 'ul',
    'up-right': 'ur',
    'down-left': 'dl',
    'down-right': 'dr',
    any: 'a'
};
const NET_CODE_TO_DIR = {
    u: 'up',
    d: 'down',
    l: 'left',
    r: 'right',
    ul: 'up-left',
    ur: 'up-right',
    dl: 'down-left',
    dr: 'down-right',
    a: 'any'
};
const COLORS = ['#ef4444', '#3b82f6'];
const EDGE_BUFFER = 55;
const TRAIL_MAX_AGE = 0.16; // Seconds before cursor swipe trail fades completely away

function segmentIntersectsRect(x1, y1, x2, y2, rx, ry, rw, rh) {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    if (maxX < rx || minX > rx + rw || maxY < ry || minY > ry + rh) {
        return false;
    }

    const pointInRect = (px, py) => px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
    if (pointInRect(x1, y1) || pointInRect(x2, y2)) return true;

    const ccw = (ax, ay, bx, by, cx, cy) => (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
    const segsIntersect = (ax, ay, bx, by, cx, cy, dx, dy) =>
        ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
        ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy);

    return (
        segsIntersect(x1, y1, x2, y2, rx, ry, rx + rw, ry) ||
        segsIntersect(x1, y1, x2, y2, rx + rw, ry, rx + rw, ry + rh) ||
        segsIntersect(x1, y1, x2, y2, rx + rw, ry + rh, rx, ry + rh) ||
        segsIntersect(x1, y1, x2, y2, rx, ry + rh, rx, ry)
    );
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = Math.random() * 8 + 4;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8;
        this.alpha = 1;
        this.gravity = 0.22;
    }

    update(dtScale) {
        this.x += this.vx * dtScale;
        this.y += this.vy * dtScale;
        this.vy += this.gravity * dtScale;
        this.alpha -= 0.024 * dtScale;
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class FloatingText {
    constructor(x, y, text, color = '#ffffff', size = 22) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.size = size;
        this.alpha = 1;
        this.vy = -1.6;
    }

    update(dtScale) {
        this.y += this.vy * dtScale;
        this.alpha -= 0.022 * dtScale;
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.font = `800 ${this.size}px Poppins, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.strokeText(this.text, this.x, this.y);
        ctx.fillStyle = this.color;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

export class BeatNinjaBoard {
    constructor(canvas, options = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.mode = options.mode || 'solo'; // 'solo' | 'versus' | 'mirror'
        this.audio = options.audio || null;
        this.callbacks = options.callbacks || {};

        this.worldWidth = options.worldWidth || VERSUS_WIDTH;
        this.worldHeight = options.worldHeight || VERSUS_HEIGHT;
        this.autoSizeToContainer = Boolean(options.autoSizeToContainer);
        this.fillArenaHeight = Boolean(options.fillArenaHeight);

        this.state = 'idle'; // 'idle' | 'playing' | 'paused' | 'ended'
        this.track = null;
        this.customBlockColors = null; // Optional [leftHex, rightHex] user override for Solo mode

        // Gameplay stats
        this.score = 0;
        this.lives = 3;
        this.maxLives = 4;
        this.startingLives = 3;
        this.multiplier = 1;
        this.maxMultiplier = 8;
        this.comboThreshold = 20;
        this.combo = 0;
        this.maxCombo = 0;

        // Beatmap & Speed Loop State
        this.songTime = 0;
        this.nextNoteIdx = 0;
        this.loopCount = 0;
        this.speedMultiplier = 1.0;
        this.loopOnEnd = options.loopOnEnd !== false;

        // Sabotage (versus)
        this.sabotageCharge = 0;
        this.bombsSent = 0;
        this.incomingWarnings = []; // { x, timer, duration }
        this.attackFlashTimer = 0;

        // Entities
        this.blocks = [];
        this.particles = [];
        this.floatingTexts = [];
        this.swipeTrail = [];
        this.lastPointerPos = null;
        this.activeTouchId = null;
        this.nextBlockId = 1;
        this.pendingNetworkEvents = [];

        this.isSwiping = false;
        this.isAutoSliceEnabled = false;

        // Screen shake
        this.shakeDuration = 0;
        this.shakeMagnitude = 0;
        this.shakeElapsed = 0;

        if (this.mode !== 'mirror') {
            this.bindInput();
        }
        this.resize();
    }

    getBlockSize() {
        if (this.mode === 'solo' && this.autoSizeToContainer) {
            return Math.round(Math.max(54, Math.min(BLOCK_SIZE, (this.worldWidth - 28) / 5.4)));
        }
        return BLOCK_SIZE;
    }

    getEdgeBuffer() {
        if (this.mode === 'solo' && this.autoSizeToContainer) {
            return Math.round(Math.max(12, Math.min(EDGE_BUFFER, this.worldWidth * 0.045)));
        }
        return EDGE_BUFFER;
    }

    getHitZoneY() {
        return this.worldHeight * 0.72;
    }

    getBaseFallSpeedPxPerSec() {
        return this.worldHeight * 0.35;
    }

    getLeadTimeSongSec() {
        const travel = this.getHitZoneY() + this.getBlockSize() / 2;
        return travel / this.getBaseFallSpeedPxPerSec();
    }

    mapBeatmapX(noteX) {
        if (this.worldWidth === VERSUS_WIDTH) {
            return noteX;
        }
        const blockSize = this.getBlockSize();
        const edgeBuffer = this.getEdgeBuffer();
        const centerRatio = (noteX + BLOCK_SIZE / 2) / VERSUS_WIDTH;
        const mapped = centerRatio * this.worldWidth - blockSize / 2;
        return Math.max(edgeBuffer, Math.min(this.worldWidth - blockSize - edgeBuffer, mapped));
    }

    resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (this.autoSizeToContainer && this.canvas.parentElement) {
            const w = Math.max(300, this.canvas.parentElement.clientWidth);
            const h = Math.max(400, this.canvas.parentElement.clientHeight);
            this.worldWidth = w;
            this.worldHeight = h;
            this.canvas.width = Math.floor(w * dpr);
            this.canvas.height = Math.floor(h * dpr);
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        } else if (this.fillArenaHeight && this.canvas.parentElement) {
            const pw = this.canvas.parentElement.clientWidth;
            const ph = this.canvas.parentElement.clientHeight;
            if (pw > 0 && ph > 0) {
                // Keep logical width = VERSUS_WIDTH (600) so all lanes & 80px blocks stay square,
                // while adapting logical height to fill the full mobile screen with zero black bars.
                const aspect = ph / pw;
                const fittedHeight = Math.round(Math.max(700, Math.min(1150, VERSUS_WIDTH * aspect)));
                this.worldWidth = VERSUS_WIDTH;
                this.worldHeight = fittedHeight;

                const targetAspect = this.worldWidth / this.worldHeight;
                let cssW = pw;
                let cssH = pw / targetAspect;
                if (cssH > ph) {
                    cssH = ph;
                    cssW = ph * targetAspect;
                }
                this.canvas.style.width = `${Math.floor(cssW)}px`;
                this.canvas.style.height = `${Math.floor(cssH)}px`;
            }
            this.canvas.width = Math.floor(this.worldWidth * dpr);
            this.canvas.height = Math.floor(this.worldHeight * dpr);
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        } else {
            this.canvas.width = Math.floor(this.worldWidth * dpr);
            this.canvas.height = Math.floor(this.worldHeight * dpr);
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (this.canvas.parentElement) {
                const pw = this.canvas.parentElement.clientWidth;
                const ph = this.canvas.parentElement.clientHeight;
                if (pw > 0 && ph > 0) {
                    const targetAspect = this.worldWidth / this.worldHeight;
                    let cssW = pw;
                    let cssH = pw / targetAspect;
                    if (cssH > ph) {
                        cssH = ph;
                        cssW = ph * targetAspect;
                    }
                    this.canvas.style.width = `${Math.floor(cssW)}px`;
                    this.canvas.style.height = `${Math.floor(cssH)}px`;
                }
            }
        }
    }

    reset(track = null) {
        this.track = track || this.track;
        this.score = 0;
        this.lives = this.startingLives;
        this.multiplier = 1;
        this.combo = 0;
        this.maxCombo = 0;
        this.sabotageCharge = 0;
        this.bombsSent = 0;
        this.incomingWarnings = [];
        this.attackFlashTimer = 0;
        this.blocks = [];
        this.particles = [];
        this.floatingTexts = [];
        this.swipeTrail = [];
        this.lastPointerPos = null;
        this.activeTouchId = null;
        this.pendingNetworkEvents = [];
        this.nextBlockId = 1;

        this.songTime = 0;
        this.nextNoteIdx = 0;
        this.loopCount = 0;
        this.speedMultiplier = 1.0;

        this.isSwiping = this.isAutoSliceEnabled && this.mode === 'solo';
        this.shakeDuration = 0;
        this.shakeMagnitude = 0;
        this.shakeElapsed = 0;
        this.state = 'playing';
        this.emitHud();
    }

    handleSongEnded() {
        if (this.state !== 'playing' || this.mode === 'mirror' || !this.track) return;

        if (!this.loopOnEnd) {
            this.state = 'finished';
            this.isSwiping = false;
            this.swipeTrail = [];
            this.floatingTexts.push(
                new FloatingText(
                    this.worldWidth / 2,
                    this.worldHeight * 0.34,
                    '🏁 SONG COMPLETE!',
                    '#60a5fa',
                    26
                )
            );
            this.emitHud();
            if (this.callbacks.onSongComplete) {
                this.callbacks.onSongComplete({
                    score: this.score,
                    maxCombo: this.maxCombo,
                    bombsSent: this.bombsSent
                });
            }
            return;
        }

        this.loopCount += 1;
        this.speedMultiplier = Math.min(4.0, Number((1 + this.loopCount * 0.5).toFixed(2)));
        this.songTime = 0;
        this.nextNoteIdx = 0;

        if (this.audio) {
            this.audio.restartTrackAtRate(this.speedMultiplier);
            this.audio.speedBoost();
        }

        this.floatingTexts.push(
            new FloatingText(
                this.worldWidth / 2,
                this.worldHeight * 0.32,
                `🔥 SPEED BOOST ${this.speedMultiplier.toFixed(2).replace(/\.?0+$/, '')}x!`,
                '#22d3ee',
                26
            )
        );
        this.pendingNetworkEvents.push({ kind: 'speed_boost', speed: this.speedMultiplier });
        this.emitHud();
    }

    pause() {
        if (this.state !== 'playing') return;
        this.state = 'paused';
        this.swipeTrail = [];
        this.lastPointerPos = null;
        this.activeTouchId = null;
    }

    resume() {
        if (this.state !== 'paused') return;
        this.state = 'playing';
        this.isSwiping = this.isAutoSliceEnabled && this.mode === 'solo';
        this.swipeTrail = [];
        this.lastPointerPos = null;
        this.activeTouchId = null;
    }

    stop(finalState = 'ended') {
        this.state = finalState;
        this.isSwiping = false;
        this.swipeTrail = [];
        this.lastPointerPos = null;
        this.activeTouchId = null;
    }

    setAutoSlice(enabled) {
        this.isAutoSliceEnabled = this.mode === 'solo' ? Boolean(enabled) : false;
        this.isSwiping = this.isAutoSliceEnabled && this.state === 'playing';
        this.swipeTrail = [];
        this.lastPointerPos = null;
    }

    isVersusMode() {
        return this.mode === 'versus' || this.mode === 'mirror';
    }

    getNormalBlockColor(colorIndex) {
        const idx = colorIndex === 1 ? 1 : 0;
        if (this.mode === 'solo') {
            if (Array.isArray(this.customBlockColors) && this.customBlockColors[idx]) {
                return this.customBlockColors[idx];
            }
            if (Array.isArray(this.track?.blockColors) && this.track.blockColors[idx]) {
                return this.track.blockColors[idx];
            }
        }
        return COLORS[idx] || COLORS[0];
    }

    setCustomBlockColors(colors) {
        if (Array.isArray(colors) && colors.length >= 2 && colors[0] && colors[1]) {
            this.customBlockColors = [colors[0], colors[1]];
        } else {
            this.customBlockColors = null;
        }
        if (this.mode === 'solo' && this.blocks.length > 0) {
            for (const b of this.blocks) {
                if (b.type === 'normal') {
                    b.color = this.getNormalBlockColor(b.colorIndex);
                }
            }
            if (this.state === 'paused' || this.state === 'playing') {
                this.draw();
            }
        }
    }

    emitHud() {
        if (this.callbacks.onHudUpdate) {
            this.callbacks.onHudUpdate({
                score: this.score,
                lives: this.lives,
                maxLives: this.maxLives,
                multiplier: this.multiplier,
                combo: this.combo,
                maxCombo: this.maxCombo,
                sabotageCharge: this.sabotageCharge,
                bombsSent: this.bombsSent,
                incomingCount: this.incomingWarnings.length,
                speedMultiplier: this.speedMultiplier,
                loopCount: this.loopCount
            });
        }
    }

    createBlockFromNote(note) {
        const blockSize = this.getBlockSize();
        const x = this.mapBeatmapX(note.x);
        const type = note.type || 'normal';
        const direction = type === 'normal' ? (note.dir || 'down') : null;
        const colorIndex = note.c || 0;

        let color = this.getNormalBlockColor(colorIndex);
        if (type === 'bomb') color = this.isVersusMode() ? '#f97316' : '#facc15';
        if (type === 'heart') color = '#f472b6';

        return {
            id: this.nextBlockId++,
            x,
            y: -blockSize,
            size: blockSize,
            type,
            isSabotage: false,
            direction,
            colorIndex,
            color,
            angle: 0,
            sliced: false,
            removeTimer: 0
        };
    }

    createSabotageBomb(x) {
        const blockSize = this.getBlockSize();
        return {
            id: this.nextBlockId++,
            x,
            y: -blockSize,
            size: blockSize,
            type: 'bomb',
            isSabotage: true,
            direction: null,
            colorIndex: 0,
            color: '#f97316',
            angle: 0,
            sliced: false,
            removeTimer: 0
        };
    }

    queueSabotage(count = 1) {
        if (this.mode === 'mirror' || this.state !== 'playing') return;
        const blockSize = this.getBlockSize();
        const edgeBuffer = this.getEdgeBuffer();
        const spawnableWidth = Math.max(0, this.worldWidth - blockSize - edgeBuffer * 2);
        for (let i = 0; i < count; i++) {
            const x = edgeBuffer + Math.random() * spawnableWidth;
            this.incomingWarnings.push({
                x,
                timer: 0.95 + i * 0.22,
                duration: 0.95 + i * 0.22
            });
        }
        this.attackFlashTimer = 0.65;
        if (this.audio) this.audio.sabotageIncoming();
        this.floatingTexts.push(
            new FloatingText(this.worldWidth / 2, 110, `⚠️ INCOMING BOMB${count > 1 ? ` x${count}` : ''}!`, '#fb7185', 24)
        );
        this.emitHud();
    }

    addParticles(x, y, color, count = 18) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    triggerShake(magnitude, durationMs) {
        this.shakeMagnitude = magnitude;
        this.shakeDuration = durationMs;
        this.shakeElapsed = 0;
    }

    update(dtSec) {
        const dtMs = dtSec * 1000;
        const dtScale = dtSec * 60;

        if (this.shakeDuration > 0) {
            this.shakeElapsed += dtMs;
            if (this.shakeElapsed >= this.shakeDuration) {
                this.shakeDuration = 0;
            }
        }

        if (this.attackFlashTimer > 0) {
            this.attackFlashTimer = Math.max(0, this.attackFlashTimer - dtSec);
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dtScale);
            if (this.particles[i].alpha <= 0) {
                this.particles.splice(i, 1);
            }
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            this.floatingTexts[i].update(dtScale);
            if (this.floatingTexts[i].alpha <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }

        // Smoothly age and fade out cursor swipe trail even when mouse is stationary
        for (let i = this.swipeTrail.length - 1; i >= 0; i--) {
            this.swipeTrail[i].age = (this.swipeTrail[i].age ?? 0) + dtSec;
            if (this.swipeTrail[i].age >= TRAIL_MAX_AGE) {
                this.swipeTrail.splice(i, 1);
            }
        }

        const fallSpeedPxPerSec = this.getBaseFallSpeedPxPerSec() * this.speedMultiplier;

        if (this.mode === 'mirror') {
            if (this.state === 'playing') {
                this.songTime += dtSec * this.speedMultiplier;
                for (let i = this.blocks.length - 1; i >= 0; i--) {
                    const b = this.blocks[i];
                    if (!b.sliced) {
                        const mult = b.isSabotage ? 1.15 : 1.0;
                        b.y += fallSpeedPxPerSec * mult * dtSec;
                    }
                    if (b.y > this.worldHeight + 40) {
                        this.blocks.splice(i, 1);
                    }
                }
            }
            return;
        }

        if (this.state !== 'playing') return;

        // Advance songTime smoothly and keep locked to audio playback clock
        this.songTime += dtSec * this.speedMultiplier;
        if (this.audio && this.audio.currentMode === 'track' && this.audio.music && !this.audio.music.paused) {
            const audioTime = this.audio.getTrackTime();
            const drift = audioTime - this.songTime;
            if (Math.abs(drift) > 0.08 && Math.abs(drift) < 3.0) {
                this.songTime += drift * 0.25;
            }
        }

        // Fallback loop check if audio ended event didn't fire (or no audio in unit tests)
        if (this.track && this.track.duration && this.songTime >= this.track.duration + 0.15) {
            this.handleSongEnded();
        }

        // Incoming sabotage warnings countdown
        for (let i = this.incomingWarnings.length - 1; i >= 0; i--) {
            const w = this.incomingWarnings[i];
            w.timer -= dtSec;
            if (w.timer <= 0) {
                this.blocks.push(this.createSabotageBomb(w.x));
                this.incomingWarnings.splice(i, 1);
                this.emitHud();
            }
        }

        // Deterministic Beatmap Spawning
        if (this.track && Array.isArray(this.track.notes)) {
            const leadTime = this.getLeadTimeSongSec();
            const notes = this.track.notes;
            while (this.nextNoteIdx < notes.length) {
                const note = notes[this.nextNoteIdx];
                const spawnAt = note.t - leadTime;
                if (this.songTime >= spawnAt) {
                    const block = this.createBlockFromNote(note);
                    // Correct initial Y if spawned slightly past spawnAt
                    const lateSongSec = Math.max(0, this.songTime - spawnAt);
                    block.y += lateSongSec * this.getBaseFallSpeedPxPerSec();
                    this.blocks.push(block);
                    this.nextNoteIdx += 1;
                } else {
                    break;
                }
            }
        }

        // Update blocks
        for (let i = this.blocks.length - 1; i >= 0; i--) {
            const block = this.blocks[i];
            if (block.sliced) {
                block.removeTimer -= dtMs;
                if (block.removeTimer <= 0) {
                    this.blocks.splice(i, 1);
                }
                continue;
            }

            const speedBoost = block.isSabotage ? 1.15 : 1.0;
            block.y += fallSpeedPxPerSec * speedBoost * dtSec;

            if (block.y > this.worldHeight) {
                if (block.type === 'normal') {
                    this.handleMiss(block);
                    if (this.lives <= 0) return;
                }
                this.blocks.splice(i, 1);
            }
        }

        if (this.swipeTrail.length > 22) {
            this.swipeTrail.splice(0, this.swipeTrail.length - 22);
        }
    }

    handleMiss(block) {
        this.lives = Math.max(0, this.lives - 1);
        this.combo = 0;
        const multDropped = this.multiplier > 1;
        this.multiplier = 1;
        const px = block.x + block.size / 2;
        const py = this.worldHeight - 20;
        this.addParticles(px, py, '#9ca3af', 14);
        this.floatingTexts.push(new FloatingText(px, this.worldHeight - 48, 'MISSED!', '#f87171', 18));
        this.pendingNetworkEvents.push({ kind: 'miss', x: px, y: py });
        if (this.audio) this.audio.miss();
        this.emitHud();
        if (multDropped && this.callbacks.onMultiplierChange) {
            this.callbacks.onMultiplierChange(this.multiplier, false);
        }
        if (this.lives <= 0) {
            this.triggerLoss();
        }
    }

    triggerLoss() {
        this.stop('ended');
        if (this.callbacks.onGameOver) {
            this.callbacks.onGameOver({
                score: this.score,
                maxCombo: this.maxCombo,
                bombsSent: this.bombsSent,
                speedMultiplier: this.speedMultiplier,
                loopCount: this.loopCount
            });
        }
    }

    checkSlice(prevX, prevY, currX, currY) {
        if (this.state !== 'playing' || this.mode === 'mirror') return;
        const dx = currX - prevX;
        const dy = currY - prevY;
        if (Math.hypot(dx, dy) < 5) return;

        const angle = Math.atan2(dy, dx);

        for (let i = this.blocks.length - 1; i >= 0; i--) {
            const block = this.blocks[i];
            if (block.sliced) continue;

            // Slightly forgiving touch hitbox on sliceable blocks; tighter on bombs so fingers don't clip them unfairly
            const pad = block.type === 'bomb' ? -4 : 10;
            if (!segmentIntersectsRect(prevX, prevY, currX, currY, block.x - pad, block.y - pad, block.size + pad * 2, block.size + pad * 2)) {
                continue;
            }

            const cx = block.x + block.size / 2;
            const cy = block.y + block.size / 2;

            if (block.type === 'bomb') {
                block.sliced = true;
                block.removeTimer = 90;
                this.lives = Math.max(0, this.lives - 1);
                this.combo = 0;
                if (this.multiplier > 1) {
                    this.multiplier = 1;
                    if (this.callbacks.onMultiplierChange) {
                        this.callbacks.onMultiplierChange(this.multiplier, false);
                    }
                }
                this.triggerShake(15, 220);
                this.addParticles(cx, cy, '#ef4444', 24);
                this.floatingTexts.push(new FloatingText(cx, cy, '💥 BOOM!', '#f87171', 24));
                this.pendingNetworkEvents.push({ kind: 'bomb', x: cx, y: cy });
                if (this.audio) this.audio.bomb();
                this.emitHud();
                if (this.lives <= 0) {
                    this.triggerLoss();
                }
                return;
            }

            if (block.type === 'heart') {
                block.sliced = true;
                block.removeTimer = 90;
                if (this.lives >= this.maxLives) {
                    if (this.callbacks.onFullLifeBounce) this.callbacks.onFullLifeBounce();
                    this.score += 50;
                    this.floatingTexts.push(new FloatingText(cx, cy, '+50 MAX HP!', '#f472b6', 20));
                } else {
                    this.lives++;
                    this.floatingTexts.push(new FloatingText(cx, cy, '❤️ +1 LIFE', '#f472b6', 22));
                }
                this.addParticles(cx, cy, block.color, 20);
                this.pendingNetworkEvents.push({ kind: 'heart', x: cx, y: cy });
                if (this.audio) this.audio.heart();
                this.emitHud();
                return;
            }

            let isCorrectAngle = block.direction === 'any';
            if (!isCorrectAngle) {
                const requiredAngle = DIRECTION_ANGLES[block.direction];
                if (requiredAngle !== undefined) {
                    const angleDiff = Math.abs(angle - requiredAngle);
                    const tolerance = Math.PI / 2.5;
                    isCorrectAngle = Math.min(angleDiff, Math.abs(angleDiff - 2 * Math.PI)) < tolerance;
                }
            }

            if (isCorrectAngle) {
                block.sliced = true;
                block.removeTimer = 90;

                const distToBeatLine = Math.abs(cy - this.getHitZoneY());
                const onBeatBonus = distToBeatLine <= 42 ? 5 : 0;
                const gained = (10 + onBeatBonus) * this.multiplier;
                this.score += gained;
                this.combo += 1;
                if (this.combo > this.maxCombo) this.maxCombo = this.combo;

                let leveledUp = false;
                if (this.combo % this.comboThreshold === 0 && this.multiplier < this.maxMultiplier) {
                    this.multiplier += 1;
                    leveledUp = true;
                    if (this.callbacks.onMultiplierChange) {
                        this.callbacks.onMultiplierChange(this.multiplier, true);
                    }
                }

                this.addParticles(cx, cy, block.color, 20);
                const label = leveledUp ? `+${gained} x${this.multiplier}!` : (onBeatBonus ? `+${gained} BEAT!` : `+${gained}`);
                this.floatingTexts.push(new FloatingText(cx, cy, label, leveledUp ? '#facc15' : (onBeatBonus ? '#38bdf8' : '#ffffff'), leveledUp ? 25 : 19));
                this.pendingNetworkEvents.push({ kind: 'slice', x: cx, y: cy, color: block.color });
                if (this.audio) this.audio.slice(this.multiplier);

                if (this.mode === 'versus') {
                    const chargeGain = 10 + (this.multiplier - 1) * 2.5;
                    this.sabotageCharge += chargeGain;
                    if (this.sabotageCharge >= 100) {
                        this.sabotageCharge -= 100;
                        if (this.incomingWarnings.length > 0) {
                            this.incomingWarnings.shift();
                            this.floatingTexts.push(new FloatingText(this.worldWidth / 2, 130, '🛡️ BOMB DEFLECTED!', '#22d3ee', 22));
                            this.pendingNetworkEvents.push({ kind: 'deflect', x: this.worldWidth / 2, y: 130 });
                            if (this.audio) this.audio.sabotageDeflect();
                        } else {
                            const count = this.multiplier >= 4 ? 2 : 1;
                            this.bombsSent += count;
                            this.floatingTexts.push(new FloatingText(this.worldWidth / 2, 130, `⚡ SABOTAGE x${count}!`, '#c084fc', 24));
                            this.pendingNetworkEvents.push({ kind: 'sabotage_send', x: this.worldWidth / 2, y: 130, count });
                            if (this.audio) this.audio.sabotageSend();
                            if (this.callbacks.onSendSabotage) {
                                this.callbacks.onSendSabotage(count);
                            }
                        }
                    }
                }

                this.emitHud();
            }
        }
    }

    exportNetworkState() {
        const yScale = VERSUS_HEIGHT / this.worldHeight;
        const events = this.pendingNetworkEvents.splice(0, this.pendingNetworkEvents.length).map(ev => (
            typeof ev.y === 'number' ? { ...ev, y: Math.round(ev.y * yScale) } : ev
        ));
        return {
            score: this.score,
            lives: this.lives,
            multiplier: this.multiplier,
            combo: this.combo,
            maxCombo: this.maxCombo,
            sabotageCharge: Math.round(this.sabotageCharge),
            bombsSent: this.bombsSent,
            speedMultiplier: this.speedMultiplier,
            loopCount: this.loopCount,
            warnings: this.incomingWarnings.map(w => ({
                x: Math.round(w.x),
                progress: Number((1 - w.timer / w.duration).toFixed(2))
            })),
            blocks: this.blocks.map(b => ({
                id: b.id,
                x: Math.round(b.x),
                y: Math.round(b.y * yScale),
                t: b.type[0],
                s: b.isSabotage ? 1 : 0,
                d: b.direction ? (NET_DIR_TO_CODE[b.direction] || '') : '',
                c: b.colorIndex,
                sl: b.sliced ? 1 : 0
            })),
            trail: this.swipeTrail.slice(-10).map(pt => [Math.round(pt.x), Math.round(pt.y * yScale)]),
            events
        };
    }

    applyNetworkState(snapshot) {
        if (this.mode !== 'mirror' || !snapshot) return;

        this.score = snapshot.score ?? this.score;
        this.lives = snapshot.lives ?? this.lives;
        this.multiplier = snapshot.multiplier ?? this.multiplier;
        this.combo = snapshot.combo ?? this.combo;
        this.maxCombo = snapshot.maxCombo ?? this.maxCombo;
        this.sabotageCharge = snapshot.sabotageCharge ?? this.sabotageCharge;
        this.bombsSent = snapshot.bombsSent ?? this.bombsSent;
        this.speedMultiplier = snapshot.speedMultiplier ?? this.speedMultiplier;
        this.loopCount = snapshot.loopCount ?? this.loopCount;

        const dirMap = NET_CODE_TO_DIR;
        const typeMap = { n: 'normal', b: 'bomb', h: 'heart' };

        if (Array.isArray(snapshot.blocks)) {
            this.blocks = snapshot.blocks.map(raw => {
                const type = typeMap[raw.t] || 'normal';
                const isSabotage = raw.s === 1;
                let color = COLORS[raw.c || 0];
                if (type === 'bomb') color = (isSabotage || this.isVersusMode()) ? '#f97316' : '#facc15';
                if (type === 'heart') color = '#f472b6';
                return {
                    id: raw.id,
                    x: raw.x,
                    y: raw.y,
                    size: BLOCK_SIZE,
                    type,
                    isSabotage,
                    direction: dirMap[raw.d] || null,
                    color,
                    angle: 0,
                    sliced: raw.sl === 1
                };
            });
        }

        if (Array.isArray(snapshot.trail)) {
            const len = snapshot.trail.length;
            this.swipeTrail = snapshot.trail.map(([x, y], idx) => ({
                x,
                y,
                age: len > 1 ? (1 - idx / (len - 1)) * (TRAIL_MAX_AGE * 0.55) : 0
            }));
        }

        if (Array.isArray(snapshot.warnings)) {
            this.incomingWarnings = snapshot.warnings.map(w => ({
                x: w.x,
                progress: w.progress
            }));
        }

        if (Array.isArray(snapshot.events)) {
            for (const ev of snapshot.events) {
                if (ev.kind === 'slice') {
                    this.addParticles(ev.x, ev.y, ev.color || '#3b82f6', 16);
                } else if (ev.kind === 'bomb') {
                    this.addParticles(ev.x, ev.y, '#ef4444', 22);
                    this.triggerShake(13, 200);
                    this.floatingTexts.push(new FloatingText(ev.x, ev.y, '💥 BOOM!', '#f87171', 22));
                } else if (ev.kind === 'heart') {
                    this.addParticles(ev.x, ev.y, '#f472b6', 16);
                } else if (ev.kind === 'miss') {
                    this.addParticles(ev.x, ev.y, '#9ca3af', 12);
                } else if (ev.kind === 'sabotage_send') {
                    this.floatingTexts.push(new FloatingText(this.worldWidth / 2, 130, `⚡ ATTACK x${ev.count || 1}!`, '#c084fc', 22));
                } else if (ev.kind === 'deflect') {
                    this.floatingTexts.push(new FloatingText(this.worldWidth / 2, 130, '🛡️ DEFLECTED!', '#22d3ee', 20));
                } else if (ev.kind === 'speed_boost') {
                    this.floatingTexts.push(new FloatingText(this.worldWidth / 2, this.worldHeight * 0.32, `🔥 ${ev.speed}x SPEED!`, '#22d3ee', 22));
                }
            }
        }

        this.emitHud();
    }

    draw() {
        const ctx = this.ctx;
        const w = this.worldWidth;
        const h = this.worldHeight;

        ctx.save();
        if (this.shakeDuration > 0 && this.shakeElapsed < this.shakeDuration) {
            const p = this.shakeElapsed / this.shakeDuration;
            const m = this.shakeMagnitude * (1 - p);
            ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
        }

        // Background
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);

        // Lane subtle guide lines (5 for built-in tracks, 4 for Beat Saber custom maps)
        const laneCount = this.track?.lanes || 5;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.lineWidth = 1;
        for (let i = 1; i < laneCount; i++) {
            const lx = (w / laneCount) * i;
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, h);
            ctx.stroke();
        }

        // Rhythm Beat Zone Line (pulsing to track BPM)
        if (this.state !== 'idle') {
            const hitY = this.getHitZoneY();
            const bpm = this.track?.bpm || 120;
            const beatPhase = (this.songTime * bpm / 60) % 1;
            const pulse = Math.pow(Math.max(0, 1 - beatPhase * 2.2), 2);

            ctx.save();
            ctx.strokeStyle = `rgba(34, 211, 238, ${0.14 + pulse * 0.34})`;
            ctx.lineWidth = 2 + pulse * 3;
            ctx.beginPath();
            ctx.moveTo(0, hitY);
            ctx.lineTo(w, hitY);
            ctx.stroke();
            ctx.restore();
        }

        // Incoming Sabotage warning lanes
        const warnBlockSize = this.getBlockSize();
        for (const warn of this.incomingWarnings) {
            const cx = warn.x + warnBlockSize / 2;
            const pulse = 0.25 + 0.2 * Math.sin(performance.now() * 0.025);
            const grad = ctx.createLinearGradient(0, 0, 0, h * 0.45);
            grad.addColorStop(0, `rgba(249, 115, 22, ${pulse})`);
            grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(warn.x, 0, warnBlockSize, h * 0.45);

            ctx.fillStyle = '#fb923c';
            ctx.font = '800 22px Poppins, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚠️', cx, 36);
        }

        if (this.state !== 'idle') {
            for (const block of this.blocks) {
                this.drawBlock(ctx, block);
            }
            for (const p of this.particles) {
                p.draw(ctx);
            }
            for (const ft of this.floatingTexts) {
                ft.draw(ctx);
            }

            if (this.swipeTrail.length > 1) {
                const baseRgb = this.mode === 'mirror' ? '244, 114, 182' : '255, 255, 255';
                const maxAlpha = this.mode === 'mirror' ? 0.72 : 0.82;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                for (let i = 1; i < this.swipeTrail.length; i++) {
                    const p0 = this.swipeTrail[i - 1];
                    const p1 = this.swipeTrail[i];
                    const life = Math.max(0, 1 - (p1.age ?? 0) / TRAIL_MAX_AGE);
                    const posFactor = i / this.swipeTrail.length;
                    const fade = life * posFactor;
                    if (fade <= 0.01) continue;
                    ctx.strokeStyle = `rgba(${baseRgb}, ${(maxAlpha * fade).toFixed(3)})`;
                    ctx.lineWidth = Math.max(1, fade * 14);
                    ctx.beginPath();
                    ctx.moveTo(p0.x, p0.y);
                    ctx.lineTo(p1.x, p1.y);
                    ctx.stroke();
                }
            }
        }

        // Red border flash when attacked
        if (this.attackFlashTimer > 0) {
            ctx.strokeStyle = `rgba(239, 68, 68, ${Math.min(0.85, this.attackFlashTimer * 1.4)})`;
            ctx.lineWidth = 10;
            ctx.strokeRect(5, 5, w - 10, h - 10);
        }

        ctx.restore();
    }

    drawBlock(ctx, block) {
        ctx.save();
        ctx.translate(block.x + block.size / 2, block.y + block.size / 2);

        if (block.sliced) {
            ctx.globalAlpha = 0.35;
            ctx.scale(1.12, 1.12);
        }

        const useSabotageBombStyle = block.type === 'bomb' && (block.isSabotage || this.isVersusMode());

        ctx.fillStyle = useSabotageBombStyle ? '#f97316' : block.color;
        if (useSabotageBombStyle) {
            const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.02);
            ctx.strokeStyle = pulse > 0.5 ? '#ef4444' : '#fef08a';
            ctx.lineWidth = 5;
            ctx.shadowColor = '#f97316';
            ctx.shadowBlur = 16;
        } else {
            ctx.strokeStyle = (block.type === 'bomb' || block.type === 'heart') ? '#4b5563' : '#ffffff';
            ctx.lineWidth = 4;
        }

        ctx.beginPath();
        ctx.roundRect(-block.size / 2, -block.size / 2, block.size, block.size, 12);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (block.type === 'normal') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            if (block.direction === 'any') {
                // Dot note: slice in any direction
                ctx.beginPath();
                ctx.arc(0, 0, block.size * 0.17, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, 0, block.size * 0.29, 0, Math.PI * 2);
                ctx.stroke();
            } else {
                const arrowAngle = DIRECTION_ANGLES[block.direction] ?? Math.PI / 2;
                const arrowSize = block.size * 0.3;
                ctx.save();
                ctx.rotate(arrowAngle);
                ctx.beginPath();
                ctx.moveTo(arrowSize, 0);
                ctx.lineTo(0, -arrowSize);
                ctx.lineTo(0, arrowSize);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
        } else if (block.type === 'bomb') {
            ctx.fillStyle = useSabotageBombStyle ? '#7f1d1d' : '#4b5563';
            ctx.beginPath();
            ctx.arc(0, 0, block.size * 0.3, 0, Math.PI * 2);
            ctx.fill();
            if (useSabotageBombStyle) {
                ctx.fillStyle = '#fef08a';
                ctx.font = '800 22px Poppins, sans-serif';
                ctx.fillText('⚡', 0, 1);
            }
        } else if (block.type === 'heart') {
            ctx.font = `${block.size * 0.56}px Poppins, sans-serif`;
            ctx.fillStyle = '#ffffff';
            ctx.fillText('❤️', 0, 2);
        }

        ctx.restore();
    }

    getCanvasCoordsFromClient(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: ((clientX - rect.left) / rect.width) * this.worldWidth,
            y: ((clientY - rect.top) / rect.height) * this.worldHeight
        };
    }

    getCanvasCoords(e) {
        let clientX, clientY;
        if (e.touches && e.touches.length > 0) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }
        return this.getCanvasCoordsFromClient(clientX, clientY);
    }

    bindInput() {
        const beginStroke = (pt) => {
            if (this.audio) this.audio.ensureContext();
            this.isSwiping = true;
            this.lastPointerPos = pt;
            this.swipeTrail = [{ x: pt.x, y: pt.y, age: 0 }];
        };

        const continueStroke = (pt) => {
            const prev = this.lastPointerPos || pt;
            if (this.swipeTrail.length === 0 && this.lastPointerPos) {
                this.swipeTrail.push({ x: prev.x, y: prev.y, age: 0 });
            }
            this.swipeTrail.push({ x: pt.x, y: pt.y, age: 0 });
            if (this.swipeTrail.length > 22) {
                this.swipeTrail.shift();
            }
            this.lastPointerPos = pt;
            this.checkSlice(prev.x, prev.y, pt.x, pt.y);
        };

        const endStroke = () => {
            this.isSwiping = false;
            this.lastPointerPos = null;
            this.activeTouchId = null;
        };

        // Mouse support (also handy when testing mobile view in desktop browsers)
        this.canvas.addEventListener('mousedown', (e) => {
            if (this.state !== 'playing' || this.isAutoSliceEnabled) return;
            beginStroke(this.getCanvasCoordsFromClient(e.clientX, e.clientY));
        });
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.state !== 'playing') return;
            if (this.isAutoSliceEnabled || this.isSwiping) {
                continueStroke(this.getCanvasCoordsFromClient(e.clientX, e.clientY));
            }
        });
        window.addEventListener('mouseup', () => {
            if (!this.isAutoSliceEnabled) endStroke();
        });
        this.canvas.addEventListener('mouseleave', () => {
            this.lastPointerPos = null;
            if (this.isAutoSliceEnabled) {
                this.swipeTrail = [];
            } else {
                this.isSwiping = false;
            }
        });

        // Dedicated multi-touch-safe swipe handling for mobile screens
        this.canvas.addEventListener('touchstart', (e) => {
            if (this.state !== 'playing') return;
            if (e.cancelable) e.preventDefault();
            if (this.activeTouchId !== null) return;
            const touch = e.changedTouches[0];
            if (!touch) return;
            this.activeTouchId = touch.identifier;
            beginStroke(this.getCanvasCoordsFromClient(touch.clientX, touch.clientY));
        }, { passive: false });

        this.canvas.addEventListener('touchmove', (e) => {
            if (this.state !== 'playing') return;
            if (e.cancelable) e.preventDefault();
            let touch = null;
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === this.activeTouchId) {
                    touch = e.changedTouches[i];
                    break;
                }
            }
            if (!touch) return;
            continueStroke(this.getCanvasCoordsFromClient(touch.clientX, touch.clientY));
        }, { passive: false });

        const onTouchEnd = (e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === this.activeTouchId) {
                    endStroke();
                    break;
                }
            }
        };
        this.canvas.addEventListener('touchend', onTouchEnd);
        this.canvas.addEventListener('touchcancel', onTouchEnd);
    }
}
