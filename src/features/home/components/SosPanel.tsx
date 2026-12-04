import { Button, SOSButton, Spinner, Text } from '@sora-app/ui';
import { useCallback, useEffect, useRef } from 'react';
import type { SosAlert } from '../../../types';
import { useResolveAlert } from '../../alerts/hooks/useResolveAlert';
import { useSendAlert } from '../../alerts/hooks/useSendAlert';
import { whatsappShareUrl } from '../../alerts/whatsappShare';
import type { AlertConfig } from '../hooks/useAlertConfig';

interface SosPanelProps {
  config: AlertConfig;
  /** Contactos que recibirán la alerta (los vinculados a Telegram). */
  contactsCount: number;
  /** Hay contactos en la red, aunque ninguno haya vinculado Telegram todavía. */
  hasContacts: boolean;
}

/**
 * Botón SOS conectado a `useSendAlert`.
 *
 * El SOSButton de la biblioteca captura `onTrigger` al empezar a presionar y lo llama al
 * terminar la cuenta (3 s después). Para que en ese momento use los datos más recientes
 * (por si se refrescaron los ajustes o la red mientras se mantenía presionado), se guardan
 * en un ref: es un valor mutable que no debe provocar renders. Así `handleTrigger` es estable.
 *
 * Al enviarse la alerta, el panel cambia a la combinación «Nocturna» del Manual de Identidad
 * (fondo Ciruela, texto Durazno), con «Estoy a salvo» en Verde Refugio y «Llamar al 911».
 */
export function SosPanel({ config, contactsCount, hasContacts }: SosPanelProps) {
  const { mutate, reset, data, isPending, isPaused, isSuccess, isError } = useSendAlert();

  const latest = useRef({ config, contactsCount });
  // Al pulsar «Estoy a salvo» el botón desaparece: el foco vuelve al SOS para no perderse en <body>.
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    latest.current = { config, contactsCount };
  }, [config, contactsCount]);

  const handleTrigger = useCallback(() => {
    const { config: c, contactsCount: n } = latest.current;
    mutate({ message: c.message, shareLocation: c.shareLocation, contactsCount: n });
  }, [mutate]);

  const resolve = useResolveAlert();
  const resolveAlert = resolve.mutate;
  const handleSafe = useCallback(() => {
    // Avisa a la red (Telegram) y vuelve al estado inicial sin esperar: el aviso sale en segundo plano.
    if (data) resolveAlert(data.id);
    reset();
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('.sora-sos')?.focus());
  }, [data, resolveAlert, reset]);

  const seconds = Math.round(config.holdDuration / 1000);
  const noContacts = contactsCount === 0;

  return (
    <section
      ref={panelRef}
      className="sos-panel"
      aria-labelledby="sos-title"
      aria-busy={isPending || undefined}
      data-sent={isSuccess || undefined}
    >
      <h2 id="sos-title" className="sr-only">
        Botón de emergencia
      </h2>

      <SOSButton
        onTrigger={handleTrigger}
        holdDuration={config.holdDuration}
        // Controlado por la mutación: si falla, el botón vuelve a su estado inicial para reintentar.
        sent={isPending || isSuccess}
        disabled={noContacts}
        hint={`Mantén ${seconds} s`}
        size={220}
      />

      {/* Estado textual (no solo visual) de la alerta. */}
      <div className="sos-panel__status">
        {isPending && isPaused && (
          // TanStack Query pausa la mutación sin conexión y la reintenta sola al volver la red.
          <Text variant="bodyBold">
            Sin conexión: tu alerta se enviará en cuanto vuelva la señal. Si es urgente, llama al{' '}
            <a href="tel:911">911</a>.
          </Text>
        )}
        {isPending && !isPaused && (
          <p className="sos-panel__line">
            <Spinner size={16} label="Enviando alerta" /> Enviando tu alerta…
          </p>
        )}
        {isSuccess && (
          <>
            <p className="sos-panel__sent-title">Tu red ya fue avisada</p>
            <p className="sos-panel__sent-text">{data && describeSent(data)}</p>
            <div className="sos-panel__sent-actions">
              {/* Verde Refugio (paleta funcional): «Estoy a salvo». Resuelve la alerta y avisa a la red. */}
              <Button variant="secondary" className="sos-panel__safe" onClick={handleSafe}>
                Estoy a salvo
              </Button>
              {/* Es navegación (abre el marcador), por eso es un enlace y no un botón. */}
              <a className="sos-panel__call" href="tel:911">
                Llamar al 911
              </a>
              {data && (
                // Extra opcional: mandar el aviso también desde su WhatsApp (ella elige el chat y pulsa Enviar).
                <a className="sos-panel__share" href={whatsappShareUrl(data)} target="_blank" rel="noreferrer">
                  Avisar también desde mi WhatsApp<span className="sr-only"> (se abre WhatsApp)</span>
                </a>
              )}
            </div>
          </>
        )}
        {isError && <Text color="error">No se envió. Puedes volver a intentarlo.</Text>}
        {!isPending && !isSuccess && !isError && (
          <Text color="secondary" variant="note">
            {noContacts
              ? hasContacts
                ? 'Ningún contacto ha vinculado Telegram todavía. En Mi red, compárteles su enlace para que reciban tus alertas.'
                : 'Agrega al menos un contacto en Mi red para poder enviar alertas.'
              : `Mantén presionado ${seconds} segundos con el dedo, el ratón o las teclas Espacio o Enter.`}
          </Text>
        )}
      </div>
    </section>
  );
}

function describeSent({ contactsNotified, location, notifications }: SosAlert) {
  const people = contactsNotified === 1 ? '1 contacto' : `${contactsNotified} contactos`;
  const how = notifications ? `Estamos avisando por Telegram a ${people}` : `Avisamos a ${people}`;
  return location ? `${how} y compartimos tu ubicación.` : `${how}.`;
}
