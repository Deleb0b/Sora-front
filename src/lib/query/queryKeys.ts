/**
 * Query keys centralizadas (patrón "query key factory").
 * Todas son arreglos serializables e incluyen cada parámetro que cambia la consulta,
 * así una invalidación de `queryKeys.contacts.all` alcanza a todas las listas de contactos.
 */
export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    me: () => [...queryKeys.auth.all, 'me'] as const,
  },
  contacts: {
    all: ['contacts'] as const,
    list: () => [...queryKeys.contacts.all, 'list'] as const,
  },
  alerts: {
    all: ['alerts'] as const,
    history: (params: { limit: number }) => [...queryKeys.alerts.all, 'history', params] as const,
  },
  settings: {
    all: ['settings'] as const,
    detail: () => [...queryKeys.settings.all, 'detail'] as const,
  },
} as const;

/** Claves de mutación (sirven para useMutationState / useIsMutating). */
export const mutationKeys = {
  auth: {
    login: ['auth', 'login'] as const,
    register: ['auth', 'register'] as const,
    logout: ['auth', 'logout'] as const,
    updateMe: ['auth', 'updateMe'] as const,
    forgotPassword: ['auth', 'forgotPassword'] as const,
    resetPassword: ['auth', 'resetPassword'] as const,
  },
  contacts: {
    create: ['contacts', 'create'] as const,
    update: ['contacts', 'update'] as const,
    remove: ['contacts', 'remove'] as const,
  },
  alerts: {
    send: ['alerts', 'send'] as const,
    resolve: ['alerts', 'resolve'] as const,
  },
  settings: {
    update: ['settings', 'update'] as const,
  },
} as const;
