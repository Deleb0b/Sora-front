import { Button, Card, Text } from '@sora-app/ui';
import { useRouteError } from 'react-router';
import { SoraLogo } from '../components/brand/SoraLogo';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

/** El navegador no pudo descargar el fragmento de una vista (sin conexión o versión nueva publicada). */
function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Loading chunk/i.test(message);
}

/**
 * Pantalla de error de las rutas (errorElement). Sustituye la pantalla por defecto de React Router,
 * que está en inglés y no ofrece salida. En una app de emergencia, incluso aquí debe estar a la mano
 * llamar al 911.
 */
export function RouteError() {
  const error = useRouteError();
  const chunk = isChunkLoadError(error);
  useDocumentTitle('Algo salió mal');

  if (import.meta.env.DEV) console.error(error);

  return (
    <main className="app-main app-main--auth route-error" tabIndex={-1}>
      <SoraLogo width={112} />
      <Card variant="elevated" padding="large">
        <div className="route-error__body" role="alert">
          <Text variant="h2" as="h1">
            {chunk ? 'No pudimos abrir esta vista' : 'Algo salió mal'}
          </Text>
          <Text>
            {chunk
              ? 'Puede que no haya conexión o que haya una versión nueva de Sora. Recarga la app para continuar.'
              : 'Ocurrió un error inesperado. Recarga la app para continuar.'}
          </Text>
          <Button fullWidth onClick={() => window.location.reload()}>
            Recargar la app
          </Button>
          <a className="route-error__call" href="tel:911">
            Si estás en peligro, llama al 911
          </a>
        </div>
      </Card>
    </main>
  );
}
