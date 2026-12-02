import { Button, Text } from '@sora-app/ui';
import { useLocation, useNavigate } from 'react-router';

interface AuthSwitchProps {
  question: string;
  actionLabel: string;
  to: string;
}

/**
 * Cambio entre Entrar y Crear cuenta. Es la acción secundaria de la pantalla: botón Violeta Voz
 * (el Coral queda reservado para la acción principal, según el manual). Conserva el estado de
 * navegación para volver a la vista que se quería abrir.
 */
export function AuthSwitch({ question, actionLabel, to }: AuthSwitchProps) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="auth-switch">
      <Text color="secondary">{question}</Text>
      <Button variant="secondary" fullWidth onClick={() => navigate(to, { state: location.state })}>
        {actionLabel}
      </Button>
    </div>
  );
}
