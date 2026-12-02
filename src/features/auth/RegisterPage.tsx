import { Card } from '@sora-app/ui';
import { ROUTES } from '../../app/routes';
import { PageHeader } from '../../components/layout';
import { AuthSwitch } from './components/AuthSwitch';
import { EmergencyCallout } from './components/EmergencyCallout';
import { RegisterForm } from './components/RegisterForm';
import { useRegister } from './hooks/useAuth';

/** Crear cuenta. Al terminar ya queda la sesión iniciada; la red de contactos empieza vacía. */
export function RegisterPage() {
  const { mutateAsync, isPending } = useRegister();

  return (
    <>
      <PageHeader title="Crear cuenta" description="Después podrás agregar a tus contactos de confianza." />
      <Card variant="elevated" padding="large">
        <RegisterForm onSubmit={mutateAsync} isPending={isPending} />
      </Card>
      <AuthSwitch question="¿Ya tienes cuenta?" actionLabel="Entrar" to={ROUTES.login} />
      <EmergencyCallout />
    </>
  );
}
