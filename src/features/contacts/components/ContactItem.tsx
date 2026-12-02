import { Badge, Button, CheckCircleIcon, ContactCard, WarningMarkIcon } from '@sora-app/ui';
import { motion, useIsPresent } from 'motion/react';
import { memo } from 'react';
import { PencilIcon, StarIcon, TrashIcon } from '../../../components/icons';
import { relationLabels } from '../../../schemas/contact.schema';
import type { Contact } from '../../../types';
import { formatPhone, formatRelative } from '../../../utils/format';
import { isOptimisticContact } from '../hooks/useContactMutations';

interface ContactItemProps {
  contact: Contact;
  /** Hay una mutación en curso sobre este contacto. */
  pending: boolean;
  onMakePrimary: (contact: Contact) => void;
  onRequestDelete: (contact: Contact) => void;
  onEdit: (contact: Contact) => void;
  /** Hay un reenvío de invitación en curso para este contacto. */
  inviting: boolean;
  onInvite: (contact: Contact) => void;
}


/**
 * Un contacto de la red. Compone `ContactCard` de la biblioteca y le agrega
 * las acciones propias de la app (principal y eliminar).
 *
 * Las alertas llegan por correo. Las funciones del teléfono (llamar, mensajes, WhatsApp/SMS)
 * están «En proceso»: no se pasan onCall/onMessage a la tarjeta y el teléfono se muestra con
 * esa insignia. Un contacto sin correo lleva un aviso (ícono + texto, no solo color).
 *
 * React.memo: al cambiar un contacto (p. ej. marcarlo como principal) la lista se vuelve
 * a renderizar, pero solo las tarjetas cuyas props cambiaron se repintan. Funciona porque
 * la lista pasa handlers estables (useCallback) y TanStack Query conserva la referencia
 * de los contactos que no cambiaron (structural sharing).
 */
export const ContactItem = memo(function ContactItem({
  contact,
  pending,
  inviting,
  onMakePrimary,
  onRequestDelete,
  onEdit,
  onInvite,
}: ContactItemProps) {
  const saving = pending || isOptimisticContact(contact);
  // Mientras se anima la salida el elemento sigue en el DOM: `inert` lo saca del orden de
  // tabulación y del árbol de accesibilidad para que nadie interactúe con un contacto ya eliminado.
  const isPresent = useIsPresent();
  const relation = contact.email
    ? `${relationLabels[contact.relation]} · ${contact.email}`
    : relationLabels[contact.relation];

  return (
    // aria-busy comunica a los lectores de pantalla que el contacto se está guardando.
    // motion.li: entra deslizándose, sale hacia la izquierda y `layout` anima el reordenamiento
    // (p. ej. al marcar a alguien como principal sube al inicio). Solo se animan transform y
    // opacity, así que el indicador de foco (outline) no se altera.
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: saving ? 0.7 : 1, y: 0 }}
      exit={{ opacity: 0, x: -32, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      className="contact-item"
      aria-busy={saving || undefined}
      inert={!isPresent || undefined}
    >
      <ContactCard
        name={contact.name}
        relation={relation}
        available={contact.available}
        avatarColor={contact.isPrimary ? 'coral' : 'malva'}
        variant={contact.isPrimary ? 'outlined' : 'elevated'}
      />

      <div className="contact-item__channels">
        {contact.email &&
          (contact.invitedAt ? (
            <p className="contact-item__invite">
              <CheckCircleIcon size={18} aria-hidden="true" />
              {/* Un solo span: el <p> es flex y separaría cada fragmento de texto con el gap. */}
              <span>
                Ya sabe que está en tu red (invitación enviada{' '}
                <time dateTime={contact.invitedAt}>{formatRelative(contact.invitedAt)}</time>).
              </span>
            </p>
          ) : (
            !isOptimisticContact(contact) && (
              <div className="contact-item__invite contact-item__invite--pending">
                <span>Aún no le llega la invitación.</span>
                <Button variant="tonal" size="small" className="touch-target" loading={inviting} onClick={() => onInvite(contact)}>
                  {inviting ? 'Enviando…' : 'Enviar invitación'}
                  <span className="sr-only"> a {contact.name}</span>
                </Button>
              </div>
            )
          ))}
        {!contact.email && (
          <p className="contact-item__warning">
            <WarningMarkIcon size={18} aria-hidden="true" />
            Sin correo: no recibirá tus alertas. Edítalo para agregarlo.
          </p>
        )}
        {contact.phone && (
          <p className="contact-item__phone">
            <span>
              <span className="sr-only">Teléfono: </span>
              {formatPhone(contact.phone)}
            </span>
            <Badge variant="neutral">Llamadas y WhatsApp: En proceso</Badge>
          </p>
        )}
      </div>

      <div className="contact-item__actions">
        {contact.isPrimary ? (
          <Badge variant="info" dot>
            Contacto principal
          </Badge>
        ) : (
          <Button
            variant="secondary"
            size="small"
            className="touch-target"
            icon={<StarIcon size={18} />}
            loading={pending}
            disabled={isOptimisticContact(contact)}
            onClick={() => onMakePrimary(contact)}
          >
            {/* El nombre accesible empieza con el texto visible (WCAG 2.5.3) y añade a quién aplica. */}
            Hacer principal<span className="sr-only"> a {contact.name}</span>
          </Button>
        )}

        {saving && (
          <span className="contact-item__status" role="status">
            Guardando…
          </span>
        )}

        {/* Botones de solo ícono: nombre accesible en aria-label; el SVG ya es aria-hidden. */}
        <Button
          variant="tonal"
          size="small"
          className="touch-target contact-item__edit"
          icon={<PencilIcon size={20} />}
          disabled={saving}
          onClick={() => onEdit(contact)}
          aria-label={`Editar a ${contact.name}`}
        />
        <Button
          variant="tonal"
          size="small"
          className="touch-target contact-item__delete"
          icon={<TrashIcon size={20} />}
          disabled={saving}
          onClick={() => onRequestDelete(contact)}
          aria-label={`Eliminar a ${contact.name} de tu red`}
        />
      </div>
    </motion.li>
  );
});
