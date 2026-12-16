export async function fetchJson(url, options, timeout = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        return { ok: response.ok, status: response.status, data: response.ok ? await response.json() : null };
    } finally {
        clearTimeout(timer);
    }
}
