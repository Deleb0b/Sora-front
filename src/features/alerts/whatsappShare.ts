import type { SosAlert } from '../../types';

/**
 * Enlace para que la usuaria avise TAMBIÉN desde su propio WhatsApp (p. ej. a un grupo con su red).
 * Abre WhatsApp con el mensaje escrito y deja elegir el chat; ella pulsa «Enviar».
 * No reemplaza al aviso automático: es un extra opcional.
 *
 * - Sin emojis: al pasar por el enlace, algunos dispositivos los muestran como «�».
 * - `api.whatsapp.com/send` en lugar de `wa.me`: `wa.me` redirige y en algunos casos vuelve a
 *   decodificar el texto, lo que rompe acentos y símbolos.
 */
export function whatsappShareUrl(alert: Pick<SosAlert, 'message' | 'location'>): string {
  const lines = ['*Alerta de Sora*', alert.message];
  lines.push(
    alert.location
      ? `Mi ubicación: https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`
      : 'No pude compartir mi ubicación.',
  );
  lines.push('Si no te contesto, llama al 911.');
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(lines.join('\n'))}`;
}
