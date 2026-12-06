import { Alert, Card, Text } from '@sora-app/ui';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { ROUTES } from '../../app/routes';
import { env } from '../../config/env';
import { PageHeader } from '../../components/layout';
import { AuthSwitch } from './components/AuthSwitch';
import { EmergencyCallout } from './components/EmergencyCallout';
import { ForgotPasswordForm } from './components/ForgotPasswordForm';
import { useForgotPassword } from './hooks/useAuth';

/** Estado de navegación desde Entrar: el correo que ya se había escrito. */
export interface ForgotPasswordState {
  email?: string;
}

/**
 * «¿Olvidaste tu contraseña?». El servidor responde igual exista o no la cuenta (no revela qué correos
 * están registrados), así que el mensaje de confirmación tampoco lo dice.
 */
export function ForgotPasswordPage() {
  const { mutateAsync, isPending } = useForgotPassword();
  const location = useLocation();
  const defaultEmail = (location.state as ForgotPasswordState | null)?.email ?? '';
  const [sentTo, setSentTo] = useState<string | null>(null);

  return (
    <>
      <PageHeader title="Recuperar contraseña" description="Te mandamos un enlace a tu correo para elegir una nueva." />
      <Card variant="elevated" padding="large">
        {sentTo ? (
          <div className="form">
            <Alert
              type="success"
              title="Revisa tu correo"
              message={`Si ${sentTo} tiene una cuenta de Sora, te llegará un enlace para cambiar tu contraseña. Vence en 30 minutos. Si no lo ves, busca en Spam o Promociones.`}
            />
            {env.isDev && !env.apiUrl && (
              <Text variant="note" color="secondary">
                Demo: el enlace aparece en la consola del navegador.
              </Text>
            )}
          </div>
        ) : (
          <ForgotPasswordForm
            defaultEmail={defaultEmail}
            isPending={isPending}
            onSubmit={async (input) => {
              await mutateAsync(input);
              setSentTo(input.email);
            }}
          />
        )}
      </Card>
      <AuthSwitch question="¿Ya la recordaste?" actionLabel="Entrar" to={ROUTES.login} />
      <EmergencyCallout />
    </>
  );
}
