const KEY = "bctt_kltn_session";

/**
 * @returns {{ email: string, role: string, linh_vuc?: string, name?: string, at: number } | null}
 */
export function getSession() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * @param {{ email: string, role: string, linh_vuc?: string, name?: string }} user
 */
export function setSession(user) {
  const payload = {
    email: user.email,
    role: user.role,
    linh_vuc: String(user.linh_vuc || "").trim(),
    name: String(user.name || "").trim(),
    at: Date.now(),
  };
  sessionStorage.setItem(KEY, JSON.stringify(payload));
}

export function clearSession() {
  sessionStorage.removeItem(KEY);
}

export function requireSession(redirectTo = "index.html") {
  const s = getSession();
  if (!s) {
    window.location.href = redirectTo;
    return null;
  }
  return s;
}
