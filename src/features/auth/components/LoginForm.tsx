import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Input } from '@sora-app/ui';
import { useForm } from 'react-hook-form';
import { applyServerErrors, FormError, useFocusFirstError } from '../../../forms';
import { loginInputSchema, type LoginFormValues, type LoginInput } from '../../../schemas/auth.schema';
import { PasswordField } from './PasswordField';

const FIELDS = ['email', 'password'] as const;

interface LoginFormProps {
  /** Debe devolver la promesa de la mutación (mutateAsync) para manejar sus errores. */
  onSubmit: (input: LoginInput) => Promise<unknown>;
  isPending: boolean;
}

/**
 * Formulario de Entrar. El error "correo o contraseña incorrectos" no se pinta en un campo
 * (no sabemos cuál falló, y no debemos decirlo): va en `root.server`, arriba del botón.
 */
export function LoginForm({ onSubmit, isPending }: LoginFormProps) {
  const { formRef, onInvalid, focusFirstError } = useFocusFirstError();
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    resetField,
    formState: { errors },
  } = useForm<LoginFormValues, unknown, LoginInput>({
    resolver: zodResolver(loginInputSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
    shouldFocusError: false,
  });

  const submit = handleSubmit(async (input) => {
    try {
      await onSubmit(input);
    } catch (error) {
      // Al fallar, vaciar la contraseña para que no haya que borrarla a mano.
      resetField('password');
      applyServerErrors(error, setError, FIELDS);
      // Foco al campo con error; si el error es general (datos incorrectos), a la contraseña
      // vacía para volver a escribirla. El mensaje se anuncia solo (role="alert").
      focusFirstError(() => setFocus('password'));
    }
  }, onInvalid);

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-busy={isPending || undefined} className="form">
      <fieldset className="form__fieldset" disabled={isPending}>
        <legend className="sr-only">Datos de tu cuenta</legend>
        <Input
          label="Correo"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Contraseña"
          autoComplete="current-password"
          required
          error={errors.password?.message}
          {...register('password')}
        />
      </fieldset>

      <FormError title="No pudimos iniciar tu sesión" message={errors.root?.server?.message} />

      <Button type="submit" loading={isPending} fullWidth>
        {isPending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  );
}
