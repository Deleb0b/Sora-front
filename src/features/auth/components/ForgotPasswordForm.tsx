import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Input } from '@sora-app/ui';
import { useForm } from 'react-hook-form';
import { applyServerErrors, FormError, useFocusFirstError } from '../../../forms';
import {
  forgotPasswordInputSchema,
  type ForgotPasswordFormValues,
  type ForgotPasswordInput,
} from '../../../schemas/auth.schema';

const FIELDS = ['email'] as const;

interface ForgotPasswordFormProps {
  onSubmit: (input: ForgotPasswordInput) => Promise<unknown>;
  isPending: boolean;
  /** Correo que ya se había escrito en Entrar, para no volver a escribirlo. */
  defaultEmail?: string;
}

/** «¿Olvidaste tu contraseña?»: solo el correo. */
export function ForgotPasswordForm({ onSubmit, isPending, defaultEmail = '' }: ForgotPasswordFormProps) {
  const { formRef, onInvalid, focusFirstError } = useFocusFirstError();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues, unknown, ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordInputSchema),
    defaultValues: { email: defaultEmail },
    mode: 'onTouched',
    shouldFocusError: false,
  });

  const submit = handleSubmit(async (input) => {
    try {
      await onSubmit(input);
    } catch (error) {
      applyServerErrors(error, setError, FIELDS);
      focusFirstError();
    }
  }, onInvalid);

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-busy={isPending || undefined} className="form">
      <fieldset className="form__fieldset" disabled={isPending}>
        <legend className="sr-only">Correo de tu cuenta</legend>
        <Input
          label="Correo"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          helperText="El de tu cuenta de Sora."
          error={errors.email?.message}
          {...register('email')}
        />
      </fieldset>

      <FormError title="No pudimos mandar el enlace" message={errors.root?.server?.message} />

      <Button type="submit" loading={isPending} fullWidth>
        {isPending ? 'Enviando…' : 'Enviarme el enlace'}
      </Button>
    </form>
  );
}
