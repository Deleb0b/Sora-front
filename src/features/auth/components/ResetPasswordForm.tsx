import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@sora-app/ui';
import { useForm } from 'react-hook-form';
import { applyServerErrors, FormError, useFocusFirstError } from '../../../forms';
import { PASSWORD_MIN, resetPasswordInputSchema } from '../../../schemas/auth.schema';
import { PasswordField } from './PasswordField';

const FIELDS = ['password'] as const;

/** El token viene en el enlace, no en el formulario: aquí solo se valida la contraseña. */
const passwordOnlySchema = resetPasswordInputSchema.pick({ password: true });

interface ResetPasswordFormProps {
  onSubmit: (password: string) => Promise<unknown>;
  isPending: boolean;
}

/** Nueva contraseña (desde el enlace del correo). Mismas reglas que al crear la cuenta. */
export function ResetPasswordForm({ onSubmit, isPending }: ResetPasswordFormProps) {
  const { formRef, onInvalid, focusFirstError } = useFocusFirstError();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(passwordOnlySchema),
    defaultValues: { password: '' },
    mode: 'onTouched',
    shouldFocusError: false,
  });

  const submit = handleSubmit(async ({ password }) => {
    try {
      await onSubmit(password);
    } catch (error) {
      // Enlace caducado o ya usado: llega como error general (root.server), no del campo.
      applyServerErrors(error, setError, FIELDS);
      focusFirstError();
    }
  }, onInvalid);

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-busy={isPending || undefined} className="form">
      <fieldset className="form__fieldset" disabled={isPending}>
        <legend className="sr-only">Tu nueva contraseña</legend>
        <PasswordField
          label="Nueva contraseña"
          autoComplete="new-password"
          required
          helperText={`Al menos ${PASSWORD_MIN} caracteres.`}
          error={errors.password?.message}
          {...register('password')}
        />
      </fieldset>

      <FormError title="No pudimos cambiar tu contraseña" message={errors.root?.server?.message} />

      <Button type="submit" loading={isPending} fullWidth>
        {isPending ? 'Guardando…' : 'Guardar y entrar'}
      </Button>
    </form>
  );
}
