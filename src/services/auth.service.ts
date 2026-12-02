import { authResponseSchema, userSchema } from '../schemas/auth.schema';
import type { AuthResponse, LoginInput, RegisterInput, UpdateAccountInput, User } from '../types';
import { http } from './http';

/** Capa de servicios de cuentas y sesión. Guardar el token es cosa de los hooks, no de aquí. */
export const authService = {
  login: (input: LoginInput) => http.post<AuthResponse>('/auth/login', input, { schema: authResponseSchema }),
  register: (input: RegisterInput) => http.post<AuthResponse>('/auth/register', input, { schema: authResponseSchema }),
  logout: () => http.post<void>('/auth/logout', undefined),
  me: (signal?: AbortSignal) => http.get<User>('/auth/me', { signal, schema: userSchema }),
  updateMe: (input: UpdateAccountInput) => http.patch<User>('/auth/me', input, { schema: userSchema }),
};
