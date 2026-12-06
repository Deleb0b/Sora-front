import { Alert, Card } from '@sora-app/ui';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES } from '../../app/routes';
import { PageHeader } from '../../components/layout';
import { useToast } from '../../components/feedback';
import { AuthSwitch } from './components/AuthSwitch';
import { EmergencyCallout } from './components/EmergencyCallout';
import { ResetPasswordForm } from './components/ResetPasswordForm';
import { useResetPassword } from './hooks/useAuth';

/** El enlace del correo es `/restablecer-contrasena#token=…`: el token va después de `#` y no llega a ningún servidor. */
const readTokenFromUrl = () => new URLSearchParams(window.location.hash.slice(1)).get('token')?.trim() || null;

/**
 * Elegir una contraseña nueva con el enlace del correo.
 *
 * Esta ruta no usa `GuestOnly`: si la usuaria tiene una sesión abierta en este dispositivo, el enlace debe
 * funcionar igual. Al terminar, el servidor cierra todas las sesiones y devuelve una nueva: se entra directo.
 */
export function ResetPasswordPage() {
  const [token] = useState(readTokenFromUrl);
  const { mutateAsync, isPending } = useResetPassword();
  const navigate = useNavigate();
  const toast = useToast();

  // Quitar el token de la barra de direcciones (y del historial) en cuanto se leyó.
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);

  return (
    <>
      <PageHeader title="Nueva contraseña" description="Elige una contraseña que no uses en otras cuentas." />
      <Card variant="elevated" padding="large">
        {token ? (
          <ResetPasswordForm
            isPending={isPending}
            onSubmit={async (password) => {
              await mutateAsync({ token, password });
              toast.success('Contraseña cambiada', 'Cerramos tus otras sesiones por seguridad.');
              navigate(ROUTES.home, { replace: true });
            }}
          />
        ) : (
          <Alert
            type="error"
            title="Este enlace no está completo"
            message="Ábrelo directo desde el correo que te mandamos, o pide uno nuevo."
          />
        )}
      </Card>
      <AuthSwitch question="¿El enlace ya no sirve?" actionLabel="Pedir un enlace nuevo" to={ROUTES.forgotPassword} />
      <EmergencyCallout />
    </>
  );
}
