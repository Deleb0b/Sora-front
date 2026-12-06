import type { Contact, Settings, SosAlert, User } from '../types';

/**
 * "Base de datos" de la API simulada. Se guarda en localStorage para que
 * los cambios sobrevivan a recargas. Solo contiene datos de demostración.
 *
 * Cuentas de demostración (las mismas que carga `npm run db:seed` en Sora-back):
 *   demo@sora.app    / sora1234   3 contactos y 34 alertas
 *   prueba@sora.app  / sora1234   cuenta vacía
 */

// v4: los contactos ya no tienen correo; se vinculan por Telegram.
const STORAGE_KEY = 'sora:mock-db:v4';

export const DEMO_PASSWORD = 'sora1234';

/** Solo para la simulación en el navegador: un servidor real nunca guarda contraseñas en claro. */
export interface MockUser extends User {
  password: string;
}

export interface MockAccountData {
  contacts: Contact[];
  alerts: SosAlert[];
  settings: Settings;
}

export interface MockDb {
  users: MockUser[];
  /** token → id de la usuaria */
  sessions: Record<string, string>;
  /**
   * Enlaces para restablecer la contraseña: token → usuaria y vencimiento. Opcional porque las bases
   * guardadas en localStorage antes de esta función no lo tienen.
   */
  resets?: Record<string, { userId: string; expiresAt: string }>;
  /** id de la usuaria → sus datos */
  data: Record<string, MockAccountData>;
}

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

/** La API simulada no tiene bot: los enlaces apuntan a un bot ficticio (t.me/SoraDemoBot). */
export const pendingTelegram = (): Contact['telegram'] => ({
  linked: false,
  linkedAt: null,
  link: `https://t.me/SoraDemoBot?start=demo-${Math.random().toString(36).slice(2, 12)}`,
});
const linkedSince = (m: number): Contact['telegram'] => ({ linked: true, linkedAt: minutesAgo(m), link: null });

export const DEFAULT_SETTINGS: Settings = {
  alertMessage: 'Necesito ayuda. Esta es mi ubicación actual, por favor contáctame.',
  shareLocation: true,
  notifyAuthorities: false,
  holdDuration: '3000',
};

export const emptyAccountData = (): MockAccountData => ({ contacts: [], alerts: [], settings: { ...DEFAULT_SETTINGS } });

function seedAlerts(): SosAlert[] {
  const messages = [
    'Necesito ayuda, esta es mi ubicación.',
    'Me siento insegura, por favor llámame.',
    'Alerta de prueba.',
  ];
  const statuses: SosAlert['status'][] = ['resuelta', 'cancelada', 'resuelta', 'enviada'];
  // 34 alertas espaciadas ~1.5 días para que el historial tenga varias páginas.
  return Array.from({ length: 34 }, (_, i) => ({
    id: `alerta-${34 - i}`,
    createdAt: minutesAgo(90 + i * 2_100),
    status: i === 0 ? 'resuelta' : statuses[i % statuses.length],
    message: messages[i % messages.length],
    location: i % 3 === 0 ? null : { lat: 19.7008 + i * 0.001, lng: -101.1844 - i * 0.001 },
    contactsNotified: (i % 3) + 1,
  }));
}

function seed(): MockDb {
  const createdAt = minutesAgo(60 * 24 * 60);
  return {
    users: [
      { id: 'u-demo', name: 'Demo Sora', email: 'demo@sora.app', password: DEMO_PASSWORD, phone: null, createdAt },
      { id: 'u-prueba', name: 'Cuenta de prueba', email: 'prueba@sora.app', password: DEMO_PASSWORD, phone: null, createdAt },
    ],
    sessions: {},
    data: {
      'u-demo': {
        contacts: [
          // Mamá y Fer ya vincularon Telegram; Ana todavía no (para ver los dos estados).
          { id: 'c-1', name: 'Mamá', phone: '4431234567', relation: 'familia', isPrimary: true, available: true, createdAt: minutesAgo(60 * 24 * 30), telegram: linkedSince(60 * 24 * 29) },
          { id: 'c-2', name: 'Fer López', phone: '4439876543', relation: 'amistad', isPrimary: false, available: true, createdAt: minutesAgo(60 * 24 * 12), telegram: linkedSince(60 * 24 * 11) },
          { id: 'c-3', name: 'Ana Ruiz', phone: '4435550101', relation: 'trabajo', isPrimary: false, available: false, createdAt: minutesAgo(60 * 24 * 3), telegram: pendingTelegram() },
        ],
        alerts: seedAlerts(),
        settings: { ...DEFAULT_SETTINGS },
      },
      'u-prueba': emptyAccountData(),
    },
  };
}

function load(): MockDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as MockDb;
  } catch {
    // localStorage no disponible o datos corruptos: se reinicia con la semilla.
  }
  return seed();
}

export const db: MockDb = load();

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Sin almacenamiento: los datos viven solo en memoria.
  }
}

/** Restablece los datos de demostración (también cierra todas las sesiones simuladas). */
export function resetDb() {
  Object.assign(db, seed());
  persist();
}

export const createId = (prefix: string) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
