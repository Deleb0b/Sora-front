import { useSyncExternalStore } from 'react';
import { getToken, subscribe } from './session';

/** Token de sesión actual; el componente se vuelve a renderizar al entrar o salir. */
export function useSessionToken(): string | null {
  return useSyncExternalStore(subscribe, getToken, () => null);
}
