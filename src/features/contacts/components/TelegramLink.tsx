import { Button, CheckCircleIcon, WarningMarkIcon } from '@sora-app/ui';
import { useCallback } from 'react';
import { useToast } from '../../../components/feedback';
import type { Contact } from '../../../types';
import { formatRelative } from '../../../utils/format';

/** Mensaje que la usuaria le manda a su contacto junto con el enlace del bot. */
export const telegramInviteText = (contact: Pick<Contact, 'name'>, link: string) =>
  `Hola, ${contact.name}: te agregué a mi red de confianza en Sora. Si alguna vez activo mi alerta, ` +
  `te llegará un aviso por Telegram con mi ubicación. Abre este enlace y pulsa «Iniciar»: ${link}`;

/**
 * Estado de Telegram de un contacto.
 * - Vinculado: palomita en Verde Refugio + texto (nunca solo color).
 * - Sin vincular: aviso con ícono Ámbar y dos acciones secundarias (Violeta Voz): compartir el enlace
 *   (menú del sistema, p. ej. WhatsApp) o copiarlo. El contacto lo abre y pulsa «Iniciar» en el bot.
 */
export function TelegramLink({ contact }: { contact: Contact }) {
  const toast = useToast();
  const { linked, linkedAt, link } = contact.telegram;

  const copy = useCallback(async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(telegramInviteText(contact, link));
      toast.success('Enlace copiado', `Pégaselo a ${contact.name} en un mensaje.`);
    } catch {
      toast.error('No se pudo copiar', link);
    }
  }, [contact, link, toast]);

  const share = useCallback(async () => {
    if (!link) return;
    const text = telegramInviteText(contact, link);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Sora: red de confianza', text });
        return;
      } catch (error) {
        // La usuaria cerró el menú de compartir: no es un error.
        if ((error as DOMException).name === 'AbortError') return;
      }
    }
    await copy();
  }, [contact, link, copy]);

  if (linked) {
    return (
      <p className="contact-item__telegram">
        <CheckCircleIcon size={18} aria-hidden="true" />
        <span>
          Recibe tus alertas por Telegram
          {linkedAt && (
            <>
              {' '}
              (vinculado <time dateTime={linkedAt}>{formatRelative(linkedAt)}</time>)
            </>
          )}
          .
        </span>
      </p>
    );
  }

  if (!link) {
    return (
      <p className="contact-item__warning">
        <WarningMarkIcon size={18} aria-hidden="true" />
        <span>Telegram no está disponible por ahora: no recibirá tus alertas.</span>
      </p>
    );
  }

  return (
    <div className="contact-item__telegram-pending">
      <p className="contact-item__warning">
        <WarningMarkIcon size={18} aria-hidden="true" />
        <span>Aún no vincula Telegram: no recibirá tus alertas. Compártele su enlace.</span>
      </p>
      <div className="contact-item__telegram-actions">
        <Button variant="secondary" size="small" className="touch-target" onClick={share}>
          Compartir enlace<span className="sr-only"> con {contact.name}</span>
        </Button>
        <Button variant="tonal" size="small" className="touch-target" onClick={copy}>
          Copiar enlace<span className="sr-only"> de {contact.name}</span>
        </Button>
      </div>
    </div>
  );
}
