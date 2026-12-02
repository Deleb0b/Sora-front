import { useCallback, useRef } from 'react';
import { focusFirstInvalid } from '../a11y';

/**
 * Foco al primer campo con error al enviar un formulario inválido.
 *
 * `shouldFocusError` de React Hook Form solo enfoca campos con `ref`; el `Select` de la
 * biblioteca no expone `ref` (se conecta con Controller). Por eso desactivamos esa opción
 * y buscamos en el DOM, en orden visual, el primer elemento con aria-invalid="true".
 *
 * Devuelve el ref para el <form> y el handler para `handleSubmit(onValid, onInvalid)`.
 * `focusFirstError(fallback)` hace lo mismo tras un error del servidor; si ningún campo quedó
 * marcado (error general), llama a `fallback` para dejar el foco en un lugar útil.
 */

/** Cuadros que se espera a que React pinte aria-invalid (los errores llegan tras un await). */
const MAX_FRAMES = 6;

export function useFocusFirstError<T extends HTMLElement = HTMLFormElement>() {
  const formRef = useRef<T>(null);

  const focusFirstError = useCallback((fallback?: () => void) => {
    // Un solo cuadro no basta: el render con los errores puede llegar después. Se reintenta
    // unos cuadros; también así el fieldset deshabilitado durante el envío ya está habilitado.
    let frame = 0;
    const attempt = () => {
      if (focusFirstInvalid(formRef.current)) return;
      if (++frame < MAX_FRAMES) requestAnimationFrame(attempt);
      else fallback?.();
    };
    requestAnimationFrame(attempt);
  }, []);

  const onInvalid = useCallback(() => focusFirstError(), [focusFirstError]);

  return { formRef, onInvalid, focusFirstError };
}
