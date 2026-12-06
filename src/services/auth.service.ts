import { authResponseSchema, userSchema } from '../schemas/auth.schema';
import type {
  AuthResponse,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateAccountInput,
  User,
} from '../types';
import { http } from './http';

/** Capa de servicios de cuentas y sesión. Guardar el token es cosa de los hooks, no de aquí. */
export const authService = {
  login: (input: LoginInput) => http.post<AuthResponse>('/auth/login', input, { schema: authResponseSchema }),
  register: (input: RegisterInput) => http.post<AuthResponse>('/auth/register', input, { schema: authResponseSchema }),
  logout: () => http.post<void>('/auth/logout', undefined),
  me: (signal?: AbortSignal) => http.get<User>('/auth/me', { signal, schema: userSchema }),
  updateMe: (input: UpdateAccountInput) => http.patch<User>('/auth/me', input, { schema: userSchema }),
  /** Manda el enlace por correo. Responde 204 exista o no la cuenta. */
  forgotPassword: (input: ForgotPasswordInput) => http.post<void>('/auth/password/forgot', input),
  /** Nueva contraseña con el token del enlace. Devuelve una sesión nueva (las anteriores se cierran). */
  resetPassword: (input: ResetPasswordInput) =>
    http.post<AuthResponse>('/auth/password/reset', input, { schema: authResponseSchema }),
};
