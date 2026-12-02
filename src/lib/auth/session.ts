/**
 * Token de sesión del lado del cliente (sin React).
 *
 * - Se guarda en localStorage para que la app abra con la sesión iniciada, también sin conexión:
 *   en una emergencia no debe aparecer una pantalla de "Entrar".
 * - Es estado del cliente, no del servidor: por eso no vive en TanStack Query. Los datos de la
 *   cuenta (`/auth/me`) sí son una consulta normal.
 * - `subscribe` + `getToken` permiten leerlo con `useSyncExternalStore` (ver useSessionToken).
 */

const STORAGE_KEY = 'sora:session-token';

/** Por qué terminó la última sesión: la pantalla de Entrar lo explica si fue por caducar. */
export type SessionEndReason = 'logout' | 'expired';

type Listener = () => void;

const listeners = new Set<Listener>();
let token: string | null = readStoredToken();
let lastEndReason: SessionEndReason | null = null;

function readStoredToken(): string | null {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

export function getToken(): string | null {
  return token;
}

export function getLastEndReason(): SessionEndReason | null {
  return lastEndReason;
}

export function startSession(newToken: string) {
  token = newToken;
  lastEndReason = null;
  try {
    localStorage.setItem(STORAGE_KEY, newToken);
  } catch {
    // Sin almacenamiento: la sesión dura lo que la pestaña.
  }
  emit();
}

export function endSession(reason: SessionEndReason) {
  if (token === null) return;
  token = null;
  lastEndReason = reason;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin almacenamiento: no hay nada que borrar.
  }
  emit();
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Otra pestaña entró o cerró sesión: sincronizar esta.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    token = event.newValue;
    if (!token) lastEndReason = 'logout';
    emit();
  });
}
