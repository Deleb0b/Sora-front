import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Input } from '@sora-app/ui';
import { useForm } from 'react-hook-form';
import { applyServerErrors, FormError, useFocusFirstError } from '../../../forms';
import {
  PASSWORD_MIN,
  registerInputSchema,
  type RegisterFormValues,
  type RegisterInput,
} from '../../../schemas/auth.schema';
import { PasswordField } from './PasswordField';

const FIELDS = ['name', 'email', 'password'] as const;

interface RegisterFormProps {
  onSubmit: (input: RegisterInput) => Promise<unknown>;
  isPending: boolean;
}

/** Formulario de Crear cuenta. Validación solo con `registerInputSchema` (Zod). */
export function RegisterForm({ onSubmit, isPending }: RegisterFormProps) {
  const { formRef, onInvalid, focusFirstError } = useFocusFirstError();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues, unknown, RegisterInput>({
    resolver: zodResolver(registerInputSchema),
    defaultValues: { name: '', email: '', password: '' },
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
      <p className="form__required-note">Todos los campos son obligatorios.</p>
      <fieldset className="form__fieldset" disabled={isPending}>
        <legend className="sr-only">Datos de tu cuenta</legend>
        <Input label="Tu nombre" autoComplete="name" required error={errors.name?.message} {...register('name')} />
        <Input
          label="Correo"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Contraseña"
          autoComplete="new-password"
          required
          helperText={`Al menos ${PASSWORD_MIN} caracteres.`}
          error={errors.password?.message}
          {...register('password')}
        />
      </fieldset>

      <FormError title="No pudimos crear tu cuenta" message={errors.root?.server?.message} />

      <Button type="submit" loading={isPending} fullWidth>
        {isPending ? 'Creando tu cuenta…' : 'Crear cuenta'}
      </Button>
    </form>
  );
}
