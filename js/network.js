const STORAGE_KEY = 'beatNinjaServerUrl';

export function normalizeServerUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    let url = raw.trim();
    if (!url) return '';

    // Strip trailing slashes
    url = url.replace(/\/+$/, '');

    // Convert http(s) -> ws(s) or add scheme if omitted
    if (/^https:\/\//i.test(url)) {
        url = 'wss://' + url.slice(8);
    } else if (/^http:\/\//i.test(url)) {
        url = 'ws://' + url.slice(7);
    } else if (!/^wss?:\/\//i.test(url)) {
        const isLocal = /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url);
        url = (isLocal ? 'ws://' : 'wss://') + url;
    }

    return url;
}

export class NetworkClient {
    constructor() {
        this.ws = null;
        this.playerId = null;
        this.connected = false;
        this.handlers = new Map();
        this.reconnectTimer = null;
        this.pingTimer = null;
        this.latencyMs = null;

        // If a ?server=... query param was passed (e.g. from an invite link), save it
        const params = new URLSearchParams(window.location.search);
        const paramServer = params.get('server');
        if (paramServer !== null) {
            const normalized = normalizeServerUrl(paramServer);
            if (normalized) {
                localStorage.setItem(STORAGE_KEY, normalized);
            } else {
                localStorage.removeItem(STORAGE_KEY);
            }
        }
    }

    getConfiguredServerUrl() {
        const stored = normalizeServerUrl(localStorage.getItem(STORAGE_KEY) || '');
        if (stored) return stored;

        const fromConfig = normalizeServerUrl(window.BEATNINJA_SERVER_URL || '');
        if (fromConfig) return fromConfig;

        return '';
    }

    getEffectiveServerUrl() {
        const configured = this.getConfiguredServerUrl();
        if (configured) return configured;

        if (!window.location.host) return '';

        // Static GitHub Pages hosts cannot run a WebSocket server on their own origin
        if (/\.github\.io$/i.test(window.location.hostname)) {
            return '';
        }

        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${proto}//${window.location.host}`;
    }

    isUsingCustomServer() {
        return Boolean(this.getConfiguredServerUrl());
    }

    setServerUrl(raw) {
        const normalized = normalizeServerUrl(raw);
        if (normalized) {
            localStorage.setItem(STORAGE_KEY, normalized);
        } else {
            localStorage.removeItem(STORAGE_KEY);
        }
        this.disconnect();
        this.connect();
        return normalized;
    }

    disconnect() {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
        this.stopPing();
        if (this.ws) {
            const old = this.ws;
            this.ws = null;
            try {
                old.close();
            } catch {
                // ignore
            }
        }
        this.connected = false;
        this.playerId = null;
    }

    on(type, fn) {
        if (!this.handlers.has(type)) {
            this.handlers.set(type, new Set());
        }
        this.handlers.get(type).add(fn);
        return () => this.handlers.get(type)?.delete(fn);
    }

    emitLocal(type, data) {
        const set = this.handlers.get(type);
        if (set) {
            for (const fn of set) fn(data);
        }
    }

    connect() {
        if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
            return;
        }

        const url = this.getEffectiveServerUrl();
        if (!url) {
            const isStaticHost = /\.github\.io$/i.test(window.location.hostname);
            this.emitLocal('connection_change', {
                connected: false,
                offline: !isStaticHost,
                noServer: isStaticHost
            });
            return;
        }

        // Guard against mixed-content SecurityError (https page -> non-local ws://)
        if (window.location.protocol === 'https:' && /^ws:\/\//i.test(url) && !/^ws:\/\/(localhost|127\.0\.0\.1)/i.test(url)) {
            this.emitLocal('connection_change', {
                connected: false,
                mixedContent: true,
                serverUrl: url
            });
            return;
        }

        let socket;
        try {
            socket = new WebSocket(url);
            this.ws = socket;
        } catch {
            this.emitLocal('connection_change', { connected: false, serverUrl: url });
            this.scheduleReconnect();
            return;
        }

        socket.addEventListener('open', () => {
            if (this.ws !== socket) return;
            this.connected = true;
            this.emitLocal('connection_change', { connected: true, serverUrl: url });
            this.startPing();
        });

        socket.addEventListener('message', (event) => {
            if (this.ws !== socket) return;
            let msg;
            try {
                msg = JSON.parse(event.data);
            } catch {
                return;
            }
            if (msg.type === 'welcome') {
                this.playerId = msg.playerId;
            }
            if (msg.type === 'pong_check' && typeof msg.ts === 'number') {
                this.latencyMs = Math.max(0, Date.now() - msg.ts);
                this.emitLocal('latency', this.latencyMs);
                return;
            }
            this.emitLocal(msg.type, msg);
        });

        socket.addEventListener('close', () => {
            if (this.ws !== socket) return;
            this.connected = false;
            this.stopPing();
            this.emitLocal('connection_change', { connected: false, serverUrl: url });
            this.scheduleReconnect();
        });

        socket.addEventListener('error', () => {
            // close event handles reconnect
        });
    }

    scheduleReconnect() {
        if (this.reconnectTimer) return;
        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
        }, 2500);
    }

    startPing() {
        this.stopPing();
        this.send({ type: 'ping_check', ts: Date.now() });
        this.pingTimer = setInterval(() => {
            this.send({ type: 'ping_check', ts: Date.now() });
        }, 5000);
    }

    stopPing() {
        if (this.pingTimer) {
            clearInterval(this.pingTimer);
            this.pingTimer = null;
        }
    }

    send(payload) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(payload));
            return true;
        }
        return false;
    }
}
