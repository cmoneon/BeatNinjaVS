export class AudioController {
    constructor(musicElement) {
        this.music = musicElement;
        if (this.music && this.music.setAttribute) {
            this.music.setAttribute('playsinline', '');
            this.music.setAttribute('webkit-playsinline', '');
        }
        this.defaultMenuMusicSrc = 'audio/BeatNinjaVS.mp3';
        this.secretMenuMusicSrc = 'audio/BeatNinjaVS-Secret.mp3';
        this.menuMusicSrc = this.defaultMenuMusicSrc;
        this.secretMenuMode = false;
        this.volume = 0.5;
        this.sfxEnabled = true;
        this.ctx = null;
        this.mediaSource = null;
        this.analyser = null;
        this.musicGainNode = null;
        this.freqData = null;

        this.menuActive = false;
        this.pendingMenuAutoplay = false;
        this.currentMode = 'none'; // 'none' | 'menu' | 'track'
        this.onTrackEnded = null;

        const saved = localStorage.getItem('beatNinjaVolume');
        if (saved !== null && !Number.isNaN(parseFloat(saved))) {
            this.volume = Math.min(1, Math.max(0, parseFloat(saved)));
        }
        const savedSfx = localStorage.getItem('beatNinjaSfx');
        if (savedSfx !== null) {
            this.sfxEnabled = savedSfx !== 'false';
        }
        this.music.volume = this.volume;

        this.music.addEventListener('ended', () => {
            if (this.currentMode === 'track' && this.onTrackEnded) {
                this.onTrackEnded();
            }
        });

        // Unlock menu music on first gesture if browser blocked autoplay
        const unlock = () => {
            this.ensureContext();
            if (this.pendingMenuAutoplay && this.menuActive && this.currentMode === 'menu') {
                this.pendingMenuAutoplay = false;
                this.connectAnalyser();
                this.music.play().catch(() => {
                    this.pendingMenuAutoplay = true;
                });
            }
        };
        window.addEventListener('pointerdown', unlock, { passive: true });
        window.addEventListener('touchend', unlock, { passive: true });
        window.addEventListener('keydown', unlock, { passive: true });
    }

    ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    connectAnalyser() {
        this.ensureContext();
        if (!this.ctx || this.analyser) return;
        try {
            this.mediaSource = this.ctx.createMediaElementSource(this.music);
            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = 256;
            this.analyser.smoothingTimeConstant = 0.72;
            this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

            this.musicGainNode = this.ctx.createGain();
            this.musicGainNode.gain.value = this.volume;

            // Keep element volume at 1 so analyser always gets crisp full-scale signal
            // while musicGainNode controls actual audible volume
            this.music.volume = 1.0;

            this.mediaSource.connect(this.analyser);
            this.analyser.connect(this.musicGainNode);
            this.musicGainNode.connect(this.ctx.destination);
        } catch {
            this.analyser = null;
            this.musicGainNode = null;
            this.music.volume = this.volume;
        }
    }

    getVisualizerData(barCount = 24) {
        const empty = { bass: 0, mid: 0, high: 0, overall: 0, bars: new Array(barCount).fill(0) };
        if (!this.analyser || !this.freqData || this.music.paused || this.volume <= 0.005) {
            return empty;
        }

        this.analyser.getByteFrequencyData(this.freqData);
        const len = this.freqData.length; // 128 bins

        let bassSum = 0;
        for (let i = 0; i < 6; i++) bassSum += this.freqData[i];
        const bass = bassSum / (6 * 255);

        let midSum = 0;
        for (let i = 6; i < 26; i++) midSum += this.freqData[i];
        const mid = midSum / (20 * 255);

        let highSum = 0;
        for (let i = 26; i < 64; i++) highSum += this.freqData[i];
        const high = highSum / (38 * 255);

        const overall = bass * 0.55 + mid * 0.32 + high * 0.13;

        // Build symmetric bars: low frequencies in center, highs on outer edges
        const half = Math.ceil(barCount / 2);
        const halfVals = new Array(half);
        const usableBins = Math.min(56, len);
        for (let i = 0; i < half; i++) {
            const binStart = Math.floor((i / half) * usableBins);
            const binEnd = Math.max(binStart + 1, Math.floor(((i + 1) / half) * usableBins));
            let sum = 0;
            for (let b = binStart; b < binEnd; b++) sum += this.freqData[b];
            halfVals[i] = Math.min(1, (sum / ((binEnd - binStart) * 255)) * 1.15);
        }

        const bars = new Array(barCount);
        for (let i = 0; i < barCount; i++) {
            const distFromCenter = Math.abs(i - (barCount - 1) / 2);
            const idx = Math.min(half - 1, Math.floor(distFromCenter));
            bars[i] = halfVals[idx];
        }

        return { bass, mid, high, overall, bars };
    }

    setVolume(level) {
        this.volume = Math.min(1, Math.max(0, level));
        if (this.musicGainNode) {
            this.musicGainNode.gain.value = this.volume;
            this.music.volume = 1.0;
        } else {
            this.music.volume = this.volume;
        }
        localStorage.setItem('beatNinjaVolume', String(this.volume));
    }

    setSfxEnabled(enabled) {
        this.sfxEnabled = Boolean(enabled);
        localStorage.setItem('beatNinjaSfx', String(this.sfxEnabled));
    }

    startMenuMusic() {
        this.menuActive = true;
        this.ensureContext();
        this.connectAnalyser();
        if (this.currentMode === 'menu' && !this.music.paused && this.music.src.endsWith(this.menuMusicSrc)) {
            return;
        }
        this.currentMode = 'menu';
        this.onTrackEnded = null;
        this.music.loop = true;
        this.music.playbackRate = 1.0;
        if (!this.music.src.endsWith(this.menuMusicSrc)) {
            this.music.src = this.menuMusicSrc;
            this.music.currentTime = 0;
        }
        if (this.musicGainNode) {
            this.musicGainNode.gain.value = this.volume;
            this.music.volume = 1.0;
        } else {
            this.music.volume = this.volume;
        }
        this.music.play().then(() => {
            this.pendingMenuAutoplay = false;
        }).catch(() => {
            this.pendingMenuAutoplay = true;
        });
    }

    setSecretMenuMusic(enabled, preserveTime = true) {
        const nextEnabled = Boolean(enabled);
        const nextSrc = nextEnabled ? this.secretMenuMusicSrc : this.defaultMenuMusicSrc;
        this.secretMenuMode = nextEnabled;
        this.menuMusicSrc = nextSrc;

        if (this.currentMode !== 'menu' && !this.menuActive) {
            return;
        }

        this.ensureContext();
        this.connectAnalyser();
        const prevTime = preserveTime && Number.isFinite(this.music.currentTime) ? this.music.currentTime : 0;
        this.menuActive = true;
        this.currentMode = 'menu';
        this.onTrackEnded = null;
        this.music.loop = true;
        this.music.playbackRate = 1.0;

        if (this.musicGainNode) {
            this.musicGainNode.gain.value = this.volume;
            this.music.volume = 1.0;
        } else {
            this.music.volume = this.volume;
        }

        this.menuSwapToken = (this.menuSwapToken || 0) + 1;
        const token = this.menuSwapToken;

        const seekAndPlay = () => {
            if (this.currentMode !== 'menu' || this.menuSwapToken !== token) return;
            const dur = Number.isFinite(this.music.duration) ? this.music.duration : 0;
            if (prevTime > 0 && dur > 0) {
                try {
                    this.music.currentTime = prevTime % dur;
                } catch {}
            }
            this.music.play().then(() => {
                this.pendingMenuAutoplay = false;
            }).catch(() => {
                this.pendingMenuAutoplay = true;
            });
        };

        if (!this.music.src.endsWith(nextSrc)) {
            this.music.src = nextSrc;
            if (this.music.readyState >= 1) {
                seekAndPlay();
            } else {
                this.music.addEventListener('loadedmetadata', seekAndPlay, { once: true });
                this.music.play().then(() => {
                    this.pendingMenuAutoplay = false;
                }).catch(() => {
                    this.pendingMenuAutoplay = true;
                });
            }
        } else if (this.music.paused) {
            this.music.play().then(() => {
                this.pendingMenuAutoplay = false;
            }).catch(() => {
                this.pendingMenuAutoplay = true;
            });
        }
    }

    stopMenuMusic() {
        this.menuActive = false;
        this.pendingMenuAutoplay = false;
        if (this.currentMode === 'menu' || this.currentMode === 'preview') {
            this.music.pause();
            this.music.currentTime = 0;
            this.currentMode = 'none';
        }
    }

    playPreview(src, startSec = 22) {
        this.ensureContext();
        this.connectAnalyser();
        this.menuActive = false;
        this.pendingMenuAutoplay = false;
        this.currentMode = 'preview';
        this.onTrackEnded = null;
        this.previewToken = (this.previewToken || 0) + 1;
        const token = this.previewToken;

        this.music.loop = true;
        this.music.playbackRate = 1.0;
        if (this.musicGainNode) {
            this.musicGainNode.gain.value = this.volume;
            this.music.volume = 1.0;
        } else {
            this.music.volume = this.volume;
        }

        const seekAndPlay = () => {
            if (this.currentMode !== 'preview' || this.previewToken !== token) return;
            const dur = Number.isFinite(this.music.duration) ? this.music.duration : 0;
            const offset = dur > 0 ? Math.min(startSec, dur * 0.25) : 0;
            try {
                this.music.currentTime = offset;
            } catch {
                // Ignore seek error if stream isn't ready yet
            }
            this.music.play().catch(() => {});
        };

        this.music.src = src;
        if (this.music.readyState >= 1) {
            seekAndPlay();
        } else {
            this.music.addEventListener('loadedmetadata', seekAndPlay, { once: true });
            this.music.play().catch(() => {});
        }
    }

    stopPreview(resumeMenu = true) {
        if (this.currentMode !== 'preview') return;
        this.music.pause();
        this.music.currentTime = 0;
        this.currentMode = 'none';
        if (resumeMenu) {
            this.startMenuMusic();
        }
    }

    playTrack(src, playbackRate = 1.0, onEnded = null) {
        this.ensureContext();
        this.menuActive = false;
        this.pendingMenuAutoplay = false;
        this.currentMode = 'track';
        this.onTrackEnded = onEnded;

        this.music.loop = false;
        this.music.src = src;
        this.music.currentTime = 0;
        if (this.musicGainNode) {
            this.musicGainNode.gain.value = this.volume;
            this.music.volume = 1.0;
        } else {
            this.music.volume = this.volume;
        }
        this.music.playbackRate = playbackRate;
        this.music.play().catch(() => {});
    }

    restartTrackAtRate(playbackRate) {
        if (this.currentMode !== 'track') return;
        this.music.currentTime = 0;
        this.music.playbackRate = playbackRate;
        this.music.play().catch(() => {});
    }

    setTrackPlaybackRate(rate) {
        this.music.playbackRate = rate;
    }

    getTrackTime() {
        if (this.currentMode !== 'track') return 0;
        return this.music.currentTime || 0;
    }

    getTrackDuration() {
        if (this.currentMode !== 'track') return 0;
        return Number.isFinite(this.music.duration) ? this.music.duration : 0;
    }

    resumeMusic() {
        this.music.play().catch(() => {});
    }

    pauseMusic() {
        this.music.pause();
    }

    playTone(freq, duration, type = 'sine', gainVal = 0.15, freqEnd = null, delay = 0) {
        if (!this.sfxEnabled || this.volume <= 0.01) return;
        this.ensureContext();
        if (!this.ctx) return;

        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const scaledGain = gainVal * Math.max(0.25, this.volume);

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (freqEnd !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
        }

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(scaledGain, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    slice(multiplier = 1) {
        const base = 360 + (multiplier - 1) * 45;
        this.playTone(base, 0.11, 'triangle', 0.18, base * 1.65);
    }

    bomb() {
        this.playTone(140, 0.28, 'sawtooth', 0.25, 38);
        this.playTone(95, 0.32, 'square', 0.18, 28, 0.02);
    }

    heart() {
        this.playTone(523.25, 0.12, 'sine', 0.16, null, 0);
        this.playTone(659.25, 0.14, 'sine', 0.16, null, 0.07);
        this.playTone(783.99, 0.18, 'sine', 0.18, null, 0.14);
    }

    miss() {
        this.playTone(170, 0.16, 'triangle', 0.14, 90);
    }

    speedBoost() {
        this.playTone(440, 0.12, 'triangle', 0.16, 660, 0);
        this.playTone(660, 0.14, 'triangle', 0.16, 990, 0.08);
        this.playTone(880, 0.22, 'sine', 0.18, 1320, 0.16);
    }

    sabotageSend() {
        this.playTone(320, 0.14, 'sawtooth', 0.14, 780, 0);
        this.playTone(540, 0.16, 'triangle', 0.16, 1080, 0.08);
    }

    sabotageIncoming() {
        this.playTone(680, 0.09, 'square', 0.12, 420, 0);
        this.playTone(680, 0.11, 'square', 0.12, 360, 0.11);
    }

    sabotageDeflect() {
        this.playTone(440, 0.09, 'sine', 0.16, 880, 0);
        this.playTone(880, 0.12, 'triangle', 0.14, 1320, 0.06);
    }

    countdownTick(isGo = false) {
        if (isGo) {
            this.playTone(880, 0.26, 'triangle', 0.22, 1174.66);
        } else {
            this.playTone(440, 0.13, 'sine', 0.18);
        }
    }

    victory() {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.playTone(f, 0.22, 'triangle', 0.18, null, i * 0.1);
        });
    }

    defeat() {
        [392, 349.23, 311.13, 261.63].forEach((f, i) => {
            this.playTone(f, 0.24, 'sawtooth', 0.13, null, i * 0.12);
        });
    }

    play8BitChime(enabled = true) {
        const notes = enabled
            ? [523.25, 659.25, 783.99, 1046.5]
            : [1046.5, 783.99, 659.25, 523.25];
        notes.forEach((f, i) => {
            this.playTone(f, 0.085, 'square', 0.11, null, i * 0.06);
        });
    }
}
