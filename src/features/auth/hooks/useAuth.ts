import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../../components/feedback';
import { endSession, startSession, useSessionToken } from '../../../lib/auth';
import { mutationKeys, queryKeys } from '../../../lib/query';
import { authService } from '../../../services';
import type {
  AuthResponse,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateAccountInput,
} from '../../../types';

/**
 * Hooks de cuenta y sesión.
 *
 * El token vive en `lib/auth/session` (estado del cliente). Al cambiar, la caché de TanStack Query
 * se vacía sola (ver queryClient.ts) y los guardas del router (RequireAuth / GuestOnly) redirigen:
 * por eso aquí no se navega a mano después de entrar o salir.
 */

export const currentUserQueryOptions = queryOptions({
  queryKey: queryKeys.auth.me(),
  queryFn: ({ signal }) => authService.me(signal),
  // La cuenta casi nunca cambia: no volver a pedirla al navegar.
  staleTime: Infinity,
});

/** Cuenta con la sesión iniciada (nombre y correo). */
export function useCurrentUser() {
  const token = useSessionToken();
  return useQuery({ ...currentUserQueryOptions, enabled: token !== null });
}

/** Guarda el token y deja la cuenta ya en caché, sin esperar a pedir /auth/me. */
function useStartSession() {
  const queryClient = useQueryClient();
  return ({ user, token }: AuthResponse) => {
    startSession(token); // vacía la caché de la sesión anterior
    queryClient.setQueryData(queryKeys.auth.me(), user);
  };
}

export function useLogin() {
  const onSuccess = useStartSession();
  return useMutation({
    mutationKey: mutationKeys.auth.login,
    mutationFn: (input: LoginInput) => authService.login(input),
    onSuccess,
  });
}

export function useRegister() {
  const onSuccess = useStartSession();
  return useMutation({
    mutationKey: mutationKeys.auth.register,
    mutationFn: (input: RegisterInput) => authService.register(input),
    onSuccess,
  });
}

/** «¿Olvidaste tu contraseña?»: pide el enlace por correo. */
export function useForgotPassword() {
  return useMutation({
    mutationKey: mutationKeys.auth.forgotPassword,
    mutationFn: (input: ForgotPasswordInput) => authService.forgotPassword(input),
  });
}

/**
 * Nueva contraseña con el enlace del correo. El servidor cierra todas las sesiones y devuelve una nueva:
 * se guarda aquí, así la usuaria entra directo a la app.
 */
export function useResetPassword() {
  const onSuccess = useStartSession();
  return useMutation({
    mutationKey: mutationKeys.auth.resetPassword,
    mutationFn: (input: ResetPasswordInput) => authService.resetPassword(input),
    onSuccess,
  });
}

/**
 * Cambiar nombre y/o correo. No es optimista: un correo nuevo puede rechazarse (contraseña
 * incorrecta, correo en uso) y no queremos mostrar por un instante un correo que no se guardó.
 */
export function useUpdateAccount() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: mutationKeys.auth.updateMe,
    mutationFn: (input: UpdateAccountInput) => authService.updateMe(input),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me(), user);
      toast.success('Cuenta actualizada', 'Tus datos se guardaron.');
    },
  });
}

/**
 * Cerrar sesión. Se cierra en este dispositivo aunque el servidor no responda (p. ej. sin conexión):
 * la usuaria pidió salir y no debe quedarse dentro por un error de red.
 */
export function useLogout() {
  return useMutation({
    mutationKey: mutationKeys.auth.logout,
    mutationFn: async () => {
      try {
        await authService.logout();
      } catch {
        // El token caducará solo en el servidor.
      } finally {
        endSession('logout');
      }
    },
  });
}
