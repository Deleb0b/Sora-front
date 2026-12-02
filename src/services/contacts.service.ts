import { contactListSchema, contactSchema } from '../schemas/contact.schema';
import type { Contact, ContactInput, ContactPatch } from '../types';
import { http } from './http';

/** Capa de servicios de contactos de emergencia. Sin React: solo peticiones. */
export const contactsService = {
  list: (signal?: AbortSignal) => http.get<Contact[]>('/contacts', { signal, schema: contactListSchema }),

  create: (input: ContactInput) => http.post<Contact>('/contacts', input, { schema: contactSchema }),

  update: (id: string, patch: ContactPatch) => http.patch<Contact>(`/contacts/${id}`, patch, { schema: contactSchema }),

  remove: (id: string) => http.delete(`/contacts/${id}`),

  /** Reenvía el correo de bienvenida («X te agregó a su red»). 429 si se envió hace poco. */
  invite: (id: string) => http.post<Contact>(`/contacts/${id}/invite`, undefined, { schema: contactSchema }),
};
