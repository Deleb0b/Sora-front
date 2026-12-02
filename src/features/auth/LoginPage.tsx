import { Alert, Card, Text } from '@sora-app/ui';
import { useState } from 'react';
import { ROUTES } from '../../app/routes';
import { env } from '../../config/env';
import { PageHeader } from '../../components/layout';
import { getLastEndReason } from '../../lib/auth';
import { AuthSwitch } from './components/AuthSwitch';
import { EmergencyCallout } from './components/EmergencyCallout';
import { LoginForm } from './components/LoginForm';
import { useLogin } from './hooks/useAuth';

/** Entrar. Al iniciar sesión, `GuestOnly` lleva a la vista que se quería abrir (o a Inicio). */
export function LoginPage() {
  const { mutateAsync, isPending } = useLogin();
  // Se lee una vez al montar: si la sesión caducó, se explica por qué se está aquí.
  const [expired] = useState(() => getLastEndReason() === 'expired');

  return (
    <>
      <PageHeader title="Entrar" description="Accede a tu red de confianza." />
      {expired && (
        <Alert type="info" title="Tu sesión terminó" message="Por seguridad, vuelve a entrar con tu correo y contraseña." />
      )}
      <Card variant="elevated" padding="large">
        <LoginForm onSubmit={mutateAsync} isPending={isPending} />
      </Card>
      <AuthSwitch question="¿Todavía no tienes cuenta?" actionLabel="Crear cuenta" to={ROUTES.register} />
      {env.isDev && !env.apiUrl && (
        <Text variant="note" color="secondary" className="auth-demo">
          Demo: <code>demo@sora.app</code> o <code>prueba@sora.app</code>, contraseña <code>sora1234</code>.
        </Text>
      )}
      <EmergencyCallout />
    </>
  );
}
