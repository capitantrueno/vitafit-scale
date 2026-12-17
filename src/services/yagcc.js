// Address of the YAGCC proxy, embedded at build time. See .env.example.
const BASE = import.meta.env.VITE_YAGCC_URL?.replace(/\/+$/, '');

export function yagccUploadUrl() {
    if (!BASE) throw new Error('VITE_YAGCC_URL is not configured');
    return `${BASE}/upload`;
}

// Free hosting puts the proxy to sleep: wake it up early so it is ready when the user syncs.
export function wakeYagcc() {
    if (BASE) fetch(`${BASE}/ping`).catch(() => {});
}
