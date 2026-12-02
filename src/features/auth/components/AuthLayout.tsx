import { Text } from '@sora-app/ui';
import { Outlet } from 'react-router';
import { MAIN_CONTENT_ID, RouteFocus, SkipLink } from '../../../a11y';
import { SoraLogo } from '../../../components/brand/SoraLogo';
import { APP_NAME } from '../../../config/env';

/**
 * Layout de Entrar y Crear cuenta: pantalla de bienvenida según el Manual de Identidad.
 * - Logotipo vertical (variante B: "pantallas de bienvenida") con su área de seguridad, y la
 *   promesa de marca «Tu red, siempre contigo».
 * - Combinación Cálida: fondo Durazno, texto Ciruela; el Coral queda solo para «Entrar».
 * - Mismos landmarks que la app (header · main), sin barra de navegación: sus destinos requieren sesión.
 */
export function AuthLayout() {
  return (
    <>
      <SkipLink />
      <header className="auth-hero">
        {/* El SVG es decorativo; el nombre accesible lo da este texto oculto. */}
        <span className="sr-only">{APP_NAME}</span>
        <SoraLogo variant="vertical" width={128} />
        <Text variant="bodyBold" as="p" className="auth-hero__promise">
          Tu red, siempre contigo
        </Text>
      </header>
      <main id={MAIN_CONTENT_ID} className="app-main app-main--auth" tabIndex={-1}>
        <Outlet />
      </main>
      <RouteFocus />
    </>
  );
}
