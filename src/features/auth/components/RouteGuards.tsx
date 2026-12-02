import { Navigate, Outlet, useLocation, type Location } from 'react-router';
import { ROUTES } from '../../../app/routes';
import { getLastEndReason, useSessionToken } from '../../../lib/auth';

/** Estado de navegación: a dónde volver después de entrar. */
export interface AuthRedirectState {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>;
}

/**
 * Rutas que necesitan sesión. Solo mira si hay token guardado, sin pedir nada al servidor:
 * así la app abre al instante y también sin conexión. Si el token ya no sirve, la primera
 * petición responde 401, la sesión se termina (http.ts) y este guarda manda a Entrar.
 */
export function RequireAuth() {
  const token = useSessionToken();
  const location = useLocation();
  if (!token) {
    // Tras cerrar sesión a propósito no se recuerda la vista: quien entre después empieza en Inicio.
    const state: AuthRedirectState = getLastEndReason() === 'logout' ? {} : { from: location };
    return <Navigate to={ROUTES.login} replace state={state} />;
  }
  return <Outlet />;
}

/** Entrar y Crear cuenta: con sesión iniciada no tienen sentido; vuelve a donde iba o a Inicio. */
export function GuestOnly() {
  const token = useSessionToken();
  const location = useLocation();
  if (token) {
    const from = (location.state as AuthRedirectState | null)?.from;
    return <Navigate to={from ?? ROUTES.home} replace />;
  }
  return <Outlet />;
}
