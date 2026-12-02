import { Button, Card } from '@sora-app/ui';
import { QueryState } from '../../../components/feedback';
import { useCurrentUser, useLogout, useUpdateAccount } from '../../auth/hooks/useAuth';
import { AccountForm } from './AccountForm';

/**
 * Tu cuenta: editar nombre y correo, y cerrar sesión.
 * Misma tarjeta (elevated) que los ajustes de la alerta, para que la vista se lea como un solo
 * sistema. Cerrar sesión queda fuera del formulario y funciona aunque /auth/me no haya cargado
 * (p. ej. sin conexión).
 */
export function AccountSection() {
  const userQuery = useCurrentUser();
  const { mutateAsync, isPending } = useUpdateAccount();
  const logout = useLogout();

  return (
    <Card variant="elevated" padding="large">
      <div className="account-section">
        <QueryState query={userQuery} loadingLabel="Cargando tu cuenta" errorTitle="No pudimos cargar tu cuenta">
          {(user) => <AccountForm user={user} onSubmit={mutateAsync} isPending={isPending} />}
        </QueryState>
        <div className="account-section__logout">
          <Button variant="tonal" fullWidth loading={logout.isPending} onClick={() => logout.mutate()}>
            {logout.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
