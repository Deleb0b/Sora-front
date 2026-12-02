import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Input, PhoneIcon } from '@sora-app/ui';
import { useForm, useWatch, type Control, type UseFormRegister } from 'react-hook-form';
import { applyServerErrors, FormError, useFocusFirstError } from '../../../forms';
import {
  updateAccountInputSchema,
  type UpdateAccountFormValues,
  type UpdateAccountInput,
  type User,
} from '../../../schemas/auth.schema';
import { PasswordField } from '../../auth/components/PasswordField';

const FIELDS = ['name', 'email', 'phone', 'currentPassword'] as const;

type FormControl = Control<UpdateAccountFormValues, unknown, UpdateAccountInput>;

interface AccountFormProps {
  user: User;
  onSubmit: (input: UpdateAccountInput) => Promise<User>;
  isPending: boolean;
}

/**
 * "Contraseña actual" solo aparece si el correo cambió. `useWatch` sobre un solo campo y en este
 * componente: al escribir el correo solo se vuelve a renderizar este bloque.
 */
function CurrentPasswordField({
  control,
  register,
  currentEmail,
  error,
}: {
  control: FormControl;
  register: UseFormRegister<UpdateAccountFormValues>;
  currentEmail: string;
  error?: string;
}) {
  const email = useWatch({ control, name: 'email' }) ?? '';
  if (email.trim().toLowerCase() === currentEmail) return null;
  return (
    <PasswordField
      label="Contraseña actual"
      autoComplete="current-password"
      required
      helperText="Para cambiar tu correo, confirma que eres tú."
      error={error}
      {...register('currentPassword')}
    />
  );
}

/** Editar nombre y correo de la cuenta. Validación solo con `updateAccountInputSchema`. */
export function AccountForm({ user, onSubmit, isPending }: AccountFormProps) {
  const { formRef, onInvalid, focusFirstError } = useFocusFirstError();
  // Sin currentPassword: con shouldUnregister el campo oculto no existe en los valores, y si
  // estuviera aquí el formulario se marcaría como modificado desde el principio.
  const defaults: UpdateAccountFormValues = { name: user.name, email: user.email, phone: user.phone ?? '' };

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    resetField,
    formState: { errors, isDirty },
  } = useForm<UpdateAccountFormValues, unknown, UpdateAccountInput>({
    resolver: zodResolver(updateAccountInputSchema),
    defaultValues: defaults,
    mode: 'onTouched',
    shouldFocusError: false,
    // Si la contraseña se oculta (el correo vuelve a ser el de antes), no se envía.
    shouldUnregister: true,
  });

  const submit = handleSubmit(async (input) => {
    try {
      const saved = await onSubmit({ ...input, currentPassword: input.currentPassword || undefined });
      reset({ name: saved.name, email: saved.email, phone: saved.phone ?? '' });
    } catch (error) {
      resetField('currentPassword');
      applyServerErrors(error, setError, FIELDS);
      focusFirstError();
    }
  }, onInvalid);

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-busy={isPending || undefined} className="form">
      <fieldset className="form__fieldset" disabled={isPending}>
        <legend className="form__legend">Tu cuenta</legend>
        <Input label="Tu nombre" autoComplete="name" required error={errors.name?.message} {...register('name')} />
        <Input
          label="Correo"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          helperText="Lo usas para entrar a Sora."
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Tu teléfono (opcional)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          icon={<PhoneIcon size={20} />}
          helperText="Va en los correos de tus alertas para que tu red pueda llamarte."
          error={errors.phone?.message}
          {...register('phone')}
        />
        <CurrentPasswordField
          control={control}
          register={register}
          currentEmail={user.email}
          error={errors.currentPassword?.message}
        />
      </fieldset>

      <FormError message={errors.root?.server?.message} />

      <div className="form__actions">
        <Button type="button" variant="tonal" onClick={() => reset(defaults)} disabled={!isDirty || isPending}>
          Descartar cambios
        </Button>
        <Button type="submit" loading={isPending} disabled={!isDirty}>
          {isPending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  );
}
