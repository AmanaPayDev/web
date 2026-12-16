/**
 * The API binds sessions to a device. A browser gets one random id, stored persistently. It is an
 * identifier, not a secret: auth tokens live only in httpOnly cookies, never in web storage.
 */
const DEVICE_ID_KEY = 'amanapay.device_id';

export function getDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  } catch {
    // Storage blocked (private mode): fall back to a per-tab id.
    return crypto.randomUUID();
  }
}

/** A readable label for the session list, e.g. "Chrome · Android". */
export function getDeviceName(userAgent: string = navigator.userAgent): string {
  const browser =
    /Edg\//.test(userAgent) ? 'Edge'
    : /Firefox\//.test(userAgent) ? 'Firefox'
    : /Chrome\//.test(userAgent) ? 'Chrome'
    : /Safari\//.test(userAgent) ? 'Safari'
    : 'Web';
  const os =
    /Android/.test(userAgent) ? 'Android'
    : /iPhone|iPad/.test(userAgent) ? 'iOS'
    : /Windows/.test(userAgent) ? 'Windows'
    : /Mac OS X/.test(userAgent) ? 'macOS'
    : /Linux/.test(userAgent) ? 'Linux'
    : '';
  return os ? `${browser} · ${os}` : browser;
}
