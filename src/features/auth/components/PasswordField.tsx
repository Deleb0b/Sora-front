import { Checkbox, Input, type InputProps } from '@sora-app/ui';
import { forwardRef, useId, useState } from 'react';

interface PasswordFieldProps extends Omit<InputProps, 'type'> {
  autoComplete: 'current-password' | 'new-password';
}

/**
 * Contraseña con opción "Mostrar contraseña". Escribir a ciegas en un teléfono y con prisa
 * provoca errores; poder verla es una ayuda de accesibilidad (WCAG 3.3.7/3.3.8).
 * El ref se reenvía al Input para que funcione con `register` de React Hook Form.
 */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(props, ref) {
  const [visible, setVisible] = useState(false);
  const toggleId = useId();

  return (
    <div className="password-field">
      <Input
        ref={ref}
        {...props}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <Checkbox id={toggleId} label="Mostrar contraseña" checked={visible} onCheckedChange={setVisible} />
    </div>
  );
});
