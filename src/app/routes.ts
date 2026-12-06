/** Rutas de la app en un solo lugar. */
export const ROUTES = {
  home: '/',
  history: '/historial',
  contacts: '/red',
  settings: '/ajustes',
  login: '/entrar',
  register: '/crear-cuenta',
  /** «¿Olvidaste tu contraseña?»: pide el enlace por correo. */
  forgotPassword: '/recuperar-contrasena',
  /** Abre el enlace del correo (`#token=…`). Sora-back arma el enlace con esta ruta: si cambia, cámbienla allá. */
  resetPassword: '/restablecer-contrasena',
} as const;
