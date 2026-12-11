// Browser storage is optional for public rendering. Never turn a storage error
// into a successful authenticated session: callers must check writes explicitly.
export function readLocalStorage(key: string): string | null {
  try { return typeof localStorage === "undefined" ? null : localStorage.getItem(key); }
  catch { return null; }
}

export function writeLocalStorage(key: string, value: string): boolean {
  try {
    if (typeof localStorage === "undefined") return false;
    localStorage.setItem(key, value);
    return localStorage.getItem(key) === value;
  } catch { return false; }
}

export function removeLocalStorage(key: string): void {
  try { if (typeof localStorage !== "undefined") localStorage.removeItem(key); }
  catch { /* An unavailable browser store must not interrupt logout/rendering. */ }
}
