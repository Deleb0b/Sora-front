import { Spinner } from '@sora-app/ui';
import { createBrowserRouter } from 'react-router';
import { AppLayout } from '../components/layout';
import { AuthLayout } from '../features/auth/components/AuthLayout';
import { GuestOnly, RequireAuth } from '../features/auth/components/RouteGuards';
import { RouteError } from './RouteError';
import { ROUTES } from './routes';

/**
 * Cada vista se carga bajo demanda (code splitting por ruta): el primer render solo
 * descarga el layout y la vista visitada. El service worker precachea todos los
 * fragmentos, así que sin conexión también están disponibles.
 */
function PageFallback() {
  return (
    <div className="query-state">
      <Spinner size={32} label="Cargando vista" />
    </div>
  );
}

/**
 * Tres ramas:
 * - Sin sesión (`GuestOnly` + `AuthLayout`): Entrar, Crear cuenta y Recuperar contraseña.
 * - Con o sin sesión (`AuthLayout`): Nueva contraseña, la que abre el enlace del correo. Debe funcionar
 *   aunque haya una sesión abierta en este dispositivo.
 * - Con sesión (`RequireAuth` + `AppLayout`): el resto de la app. Sin token redirige a Entrar
 *   recordando a dónde se iba.
 */
export const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    HydrateFallback: PageFallback,
    // Si falla una vista (p. ej. no se pudo descargar su fragmento), pantalla propia con salida al 911.
    errorElement: <RouteError />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.login, lazy: () => import('../features/auth/LoginPage').then((m) => ({ Component: m.LoginPage })) },
          {
            path: ROUTES.register,
            lazy: () => import('../features/auth/RegisterPage').then((m) => ({ Component: m.RegisterPage })),
          },
          {
            path: ROUTES.forgotPassword,
            lazy: () => import('../features/auth/ForgotPasswordPage').then((m) => ({ Component: m.ForgotPasswordPage })),
          },
        ],
      },
    ],
  },
  {
    element: <AuthLayout />,
    HydrateFallback: PageFallback,
    errorElement: <RouteError />,
    children: [
      {
        path: ROUTES.resetPassword,
        lazy: () => import('../features/auth/ResetPasswordPage').then((m) => ({ Component: m.ResetPasswordPage })),
      },
    ],
  },
  {
    element: <RequireAuth />,
    HydrateFallback: PageFallback,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: ROUTES.home, lazy: () => import('../features/home/HomePage').then((m) => ({ Component: m.HomePage })) },
          {
            path: ROUTES.history,
            lazy: () => import('../features/history/HistoryPage').then((m) => ({ Component: m.HistoryPage })),
          },
          {
            path: ROUTES.contacts,
            lazy: () => import('../features/contacts/ContactsPage').then((m) => ({ Component: m.ContactsPage })),
          },
          {
            path: ROUTES.settings,
            lazy: () => import('../features/settings/SettingsPage').then((m) => ({ Component: m.SettingsPage })),
          },
          {
            path: '*',
            lazy: () => import('../features/not-found/NotFoundPage').then((m) => ({ Component: m.NotFoundPage })),
          },
        ],
      },
    ],
  },
]);
