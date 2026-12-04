import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../../components/feedback';
import { mutationKeys, queryKeys } from '../../../lib/query';
import { alertsService } from '../../../services';
import { getErrorMessage } from '../../../utils/errors';

/**
 * «Estoy a salvo». El servidor marca la alerta como resuelta y avisa a la red por Telegram.
 * Es idempotente en el servidor, así que se puede reintentar sin miedo a duplicar avisos;
 * sin conexión, TanStack Query pausa la mutación y la envía al volver la red.
 */
export function useResolveAlert() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const mutation = useMutation({
    mutationKey: mutationKeys.alerts.resolve,
    mutationFn: (alertId: string) => alertsService.resolve(alertId),
    onSuccess: (alert) => {
      toast.success(
        'Qué bueno que estás a salvo',
        alert.notifications ? 'Marcamos tu alerta como resuelta y avisamos a tu red.' : 'Marcamos tu alerta como resuelta.',
      );
    },
    onError: (error, alertId) => {
      toast.error('No pudimos avisar que estás a salvo', getErrorMessage(error), {
        label: 'Reintentar',
        onClick: () => mutation.mutate(alertId),
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.alerts.all });
    },
  });

  return mutation;
}
