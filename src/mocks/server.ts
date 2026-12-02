import { env, LIMITS } from '../config/env';
import { loginInputSchema, registerInputSchema, updateAccountInputSchema } from '../schemas/auth.schema';
import { contactInputSchema, contactPatchSchema } from '../schemas/contact.schema';
import { sendAlertInputSchema } from '../schemas/alert.schema';
import { settingsSchema } from '../schemas/settings.schema';
import type { ApiErrorBody, Contact, FieldErrors, SosAlert, User } from '../types';
import { createId, db, emptyAccountData, persist, resetDb, type MockAccountData, type MockUser } from './db';
import type { z } from 'zod';

/**
 * API REST simulada que corre en el navegador. Mismo contrato que Sora-back.
 * Imita una red real: latencia variable, errores aleatorios de servidor,
 * errores de validación (400/401/409/422), modo sin conexión y cancelación con AbortSignal.
 *
 * Endpoints:
 *   POST   /auth/register       POST /auth/login
 *   POST   /auth/logout         GET  /auth/me    PATCH /auth/me
 *   --- requieren Authorization: Bearer <token> ---
 *   GET    /contacts            PATCH /contacts/:id
 *   POST   /contacts            DELETE /contacts/:id
 *   GET    /alerts?cursor&limit POST /alerts    POST /alerts/:id/resolve
 *   GET    /settings            PUT /settings
 */

interface MockRequest {
  method: string;
  path: string;
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

export interface MockResponse {
  status: number;
  body: unknown;
}

const FAILURE_KEY = 'sora:mock-failure-rate';

/** Permite forzar errores desde la consola para probar los rollbacks: soraMock.setFailureRate(1) */
function failureRate(): number {
  const stored = Number(globalThis.localStorage?.getItem(FAILURE_KEY));
  return globalThis.localStorage?.getItem(FAILURE_KEY) !== null && Number.isFinite(stored) ? stored : env.mockFailureRate;
}

if (env.isDev && typeof window !== 'undefined') {
  Object.assign(window, {
    soraMock: {
      setFailureRate: (rate: number) => localStorage.setItem(FAILURE_KEY, String(rate)),
      clearFailureRate: () => localStorage.removeItem(FAILURE_KEY),
      reset: resetDb,
      /** Simula que la sesión caducó en el servidor: la siguiente petición responde 401. */
      expireSessions: () => {
        db.sessions = {};
        persist();
      },
    },
  });
}

const ok = (body: unknown, status = 200): MockResponse => ({ status, body });
const fail = (status: number, message: string, fieldErrors?: FieldErrors): MockResponse => ({
  status,
  body: { message, fieldErrors } satisfies ApiErrorBody,
});

function validationError(error: z.ZodError): MockResponse {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.');
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fail(400, 'Revisa los datos marcados.', fieldErrors);
}

function delay(signal?: AbortSignal) {
  const { min, max } = env.mockLatency;
  const ms = min + Math.random() * Math.max(0, max - min);
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

const sortContacts = (list: Contact[]) =>
  [...list].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.createdAt.localeCompare(b.createdAt));

// `phone ?? null`: cuentas guardadas en localStorage antes de que existiera el teléfono.
const toUser = ({ password: _password, ...user }: MockUser): User => ({ ...user, phone: user.phone ?? null });

function openSession(userId: string) {
  const token = createId('token');
  db.sessions[token] = userId;
  return token;
}

// ---- Cuentas y sesión (públicas) ----
function authRoute(method: string, action: string | undefined, body: unknown, token?: string | null): MockResponse | null {
  if (method === 'POST' && action === 'register') {
    const parsed = registerInputSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);
    if (db.users.some((u) => u.email === parsed.data.email)) {
      return fail(409, 'Ya existe una cuenta con este correo.', { email: 'Ya existe una cuenta con este correo. Prueba a entrar.' });
    }
    const user: MockUser = { ...parsed.data, id: createId('u'), phone: null, createdAt: new Date().toISOString() };
    db.users.push(user);
    db.data[user.id] = emptyAccountData();
    const newToken = openSession(user.id);
    persist();
    return ok({ user: toUser(user), token: newToken }, 201);
  }

  if (method === 'POST' && action === 'login') {
    const parsed = loginInputSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);
    const user = db.users.find((u) => u.email === parsed.data.email);
    if (!user || user.password !== parsed.data.password) {
      return fail(401, 'El correo o la contraseña no son correctos.');
    }
    const newToken = openSession(user.id);
    persist();
    return ok({ user: toUser(user), token: newToken });
  }

  if (method === 'POST' && action === 'logout') {
    if (token) delete db.sessions[token];
    persist();
    return ok(null, 204);
  }

  return null;
}

// ---- Datos de la usuaria (requieren sesión) ----
function dataRoute(method: string, url: URL, body: unknown, user: MockUser, account: MockAccountData): MockResponse {
  const [resource, id] = url.pathname.split('/').filter(Boolean);

  if (resource === 'auth' && id === 'me' && method === 'GET') return ok(toUser(user));

  if (resource === 'auth' && id === 'me' && method === 'PATCH') {
    const parsed = updateAccountInputSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);
    const { name, email, phone, currentPassword } = parsed.data;
    // Igual que Sora-back: contraseña incorrecta → 400 en el campo (nunca 401, que cerraría la sesión).
    if (email !== user.email) {
      if (!currentPassword) {
        return fail(400, 'Revisa los datos marcados.', { currentPassword: 'Escribe tu contraseña actual para cambiar el correo.' });
      }
      if (currentPassword !== user.password) {
        return fail(400, 'Revisa los datos marcados.', { currentPassword: 'La contraseña no es correcta.' });
      }
      if (db.users.some((u) => u.email === email)) {
        return fail(409, 'Ya existe una cuenta con este correo.', { email: 'Ya existe una cuenta con este correo. Prueba a entrar.' });
      }
    }
    user.name = name;
    user.email = email;
    if (phone !== undefined) user.phone = phone;
    persist();
    return ok(toUser(user));
  }

  const phoneTaken = (phone: string | null | undefined, exceptId?: string) =>
    !!phone && account.contacts.some((c) => c.phone === phone && c.id !== exceptId);
  const emailTaken = (email: string | undefined, exceptId?: string) =>
    !!email && account.contacts.some((c) => c.email === email && c.id !== exceptId);
  const EMAIL_TAKEN = () => fail(409, 'Este correo ya está en tu red.', { email: 'Ya tienes un contacto con este correo.' });

  // ---- Contactos ----
  if (resource === 'contacts' && !id) {
    if (method === 'GET') return ok(sortContacts(account.contacts));

    if (method === 'POST') {
      const parsed = contactInputSchema.safeParse(body);
      if (!parsed.success) return validationError(parsed.error);
      if (account.contacts.length >= LIMITS.maxContacts) {
        return fail(422, `Solo puedes tener ${LIMITS.maxContacts} contactos de emergencia.`);
      }
      if (emailTaken(parsed.data.email)) return EMAIL_TAKEN();
      if (phoneTaken(parsed.data.phone)) {
        return fail(409, 'Este número ya está en tu red.', { phone: 'Ya tienes un contacto con este número.' });
      }
      const contact: Contact = {
        ...parsed.data,
        id: createId('c'),
        isPrimary: account.contacts.length === 0,
        available: true,
        createdAt: new Date().toISOString(),
        // La API simulada no envía correos: da la invitación por enviada, como haría Sora-back.
        invitedAt: new Date().toISOString(),
      };
      account.contacts.push(contact);
      persist();
      return ok(contact, 201);
    }
  }

  if (resource === 'contacts' && id) {
    const index = account.contacts.findIndex((c) => c.id === id);
    if (index === -1) return fail(404, 'Este contacto ya no existe.');

    if (method === 'PATCH') {
      const parsed = contactPatchSchema.safeParse(body);
      if (!parsed.success) return validationError(parsed.error);
      if (emailTaken(parsed.data.email, id)) return EMAIL_TAKEN();
      if (phoneTaken(parsed.data.phone, id)) {
        return fail(409, 'Este número ya está en tu red.', { phone: 'Ya tienes un contacto con este número.' });
      }
      if (parsed.data.isPrimary) account.contacts.forEach((c) => (c.isPrimary = false));
      const emailChanged = parsed.data.email !== undefined && parsed.data.email !== account.contacts[index].email;
      account.contacts[index] = {
        ...account.contacts[index],
        ...parsed.data,
        // Correo nuevo → invitación nueva.
        ...(emailChanged && { invitedAt: new Date().toISOString() }),
      };
      persist();
      return ok(account.contacts[index]);
    }

    // Reenviar la invitación (misma espera de 5 minutos que Sora-back).
    if (method === 'POST' && url.pathname.endsWith('/invite')) {
      const contact = account.contacts[index];
      if (!contact.email) return fail(400, 'Este contacto no tiene correo. Agrégaselo para invitarle.');
      if (contact.invitedAt && Date.now() - new Date(contact.invitedAt).getTime() < 5 * 60_000) {
        return fail(429, 'Acabamos de enviarle la invitación. Espera unos minutos para reenviarla.');
      }
      contact.invitedAt = new Date().toISOString();
      persist();
      return ok(contact);
    }

    if (method === 'DELETE') {
      const [removed] = account.contacts.splice(index, 1);
      // Si se elimina la principal, la siguiente pasa a ser principal.
      if (removed.isPrimary && account.contacts[0]) account.contacts[0].isPrimary = true;
      persist();
      return ok(null, 204);
    }
  }

  // ---- Alertas (paginación por cursor) ----
  if (resource === 'alerts' && !id) {
    if (method === 'GET') {
      const limit = Math.min(Number(url.searchParams.get('limit')) || LIMITS.historyPageSize, 50);
      const start = Number(url.searchParams.get('cursor')) || 0;
      const sorted = [...account.alerts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const items = sorted.slice(start, start + limit);
      const next = start + limit;
      return ok({ items, nextCursor: next < sorted.length ? String(next) : null, total: sorted.length });
    }

    if (method === 'POST') {
      const parsed = sendAlertInputSchema.safeParse(body);
      if (!parsed.success) return validationError(parsed.error);
      const alert: SosAlert = {
        id: createId('alerta'),
        createdAt: new Date().toISOString(),
        status: 'enviada',
        message: parsed.data.message,
        location: parsed.data.location,
        // Reciben la alerta los contactos con correo. La API simulada no envía nada (notifications: null).
        contactsNotified: account.contacts.filter((c) => c.email).length,
      };
      account.alerts.push(alert);
      persist();
      return ok(alert, 201);
    }
  }

  // «Estoy a salvo». La API simulada no envía WhatsApp: solo cambia el estado.
  if (resource === 'alerts' && id && method === 'POST' && url.pathname.endsWith('/resolve')) {
    const alert = account.alerts.find((a) => a.id === id);
    if (!alert) return fail(404, 'Esta alerta ya no existe.');
    if (alert.status === 'enviada') alert.status = 'resuelta';
    persist();
    return ok(alert);
  }

  // ---- Ajustes ----
  if (resource === 'settings') {
    if (method === 'GET') return ok(account.settings);
    if (method === 'PUT') {
      const parsed = settingsSchema.safeParse(body);
      if (!parsed.success) return validationError(parsed.error);
      account.settings = parsed.data;
      persist();
      return ok(account.settings);
    }
  }

  return fail(404, 'Recurso no encontrado.');
}

function route(method: string, url: URL, body: unknown, token?: string | null): MockResponse {
  const [resource, action] = url.pathname.split('/').filter(Boolean);

  if (resource === 'auth') {
    const res = authRoute(method, action, body, token);
    if (res) return res;
  }

  const userId = token ? db.sessions[token] : undefined;
  const user = userId ? db.users.find((u) => u.id === userId) : undefined;
  if (!user) return fail(401, 'Tu sesión terminó. Vuelve a entrar.');

  const account = (db.data[user.id] ??= emptyAccountData());
  return dataRoute(method, url, body, user, account);
}

export async function handleMockRequest({ method, path, body, token, signal }: MockRequest): Promise<MockResponse> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return fail(0, 'No hay conexión. Revisa tu internet e inténtalo de nuevo.');
  }

  await delay(signal);

  if (Math.random() < failureRate()) {
    return fail(503, 'El servidor no respondió. Inténtalo de nuevo en un momento.');
  }

  // Clonar para que la interfaz nunca comparta referencias con la "base de datos".
  const res = route(method, new URL(path, 'http://sora.mock'), body, token);
  return { status: res.status, body: res.body == null ? null : structuredClone(res.body) };
}
