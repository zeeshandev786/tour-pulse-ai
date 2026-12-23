import * as Dialog from '@radix-ui/react-dialog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { buildShowingRequestText, mailtoUrl, smsUrl } from '@tourpulse/shared';
import { useAuth } from '../../auth/AuthProvider.js';
import { updateStop } from '../../api/tours.js';
import { queryKeys } from '../../api/query-keys.js';
import type { StopDTO, TourDTO } from '../../api/types.js';
import { formatDateLabel, formatTime } from '../../lib/format.js';
import { Button } from '../ui/button.js';

export function ShowingRequestSheet({
  tour,
  stop,
  open,
  onOpenChange,
}: {
  tour: TourDTO;
  stop: StopDTO;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const agent = stop.property.listingAgent;

  const mutation = useMutation({
    mutationFn: (channel: 'sms' | 'email') => updateStop(tour.id, stop.id, { showingRequest: { status: 'requested', channel } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.tour(tour.id) }),
  });

  if (!agent || !user) return null;

  const timeLabel =
    stop.plannedStartAt && stop.plannedEndAt
      ? `${formatTime(stop.plannedStartAt, tour.timezone)}–${formatTime(stop.plannedEndAt, tour.timezone)}`
      : null;

  const text = buildShowingRequestText({
    listingAgentFirstName: agent.name?.split(' ')[0] ?? null,
    agentName: user.fullName,
    brokerage: user.brokerageName,
    agentPhone: user.phone,
    address: stop.property.formattedAddress,
    dateLabel: formatDateLabel(tour.localDate),
    timeLabel,
  });

  function send(channel: 'sms' | 'email') {
    if (channel === 'sms' && agent!.phone) window.location.href = smsUrl(agent!.phone, text.sms);
    if (channel === 'email' && agent!.email) window.location.href = mailtoUrl(agent!.email, text.emailSubject, text.emailBody);
    mutation.mutate(channel, { onSuccess: () => onOpenChange(false) });
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 rounded-t-2xl bg-white p-5 shadow-xl">
          <Dialog.Title className="text-lg font-semibold text-navy">Request a showing</Dialog.Title>
          <Dialog.Description className="mt-3 whitespace-pre-wrap rounded-md bg-slate-50 p-3 text-sm text-text">
            {text.sms}
          </Dialog.Description>
          <div className="mt-4 flex flex-col gap-2">
            {agent.phone && (
              <Button onClick={() => send('sms')} disabled={mutation.isPending}>
                Text listing agent
              </Button>
            )}
            {agent.email && (
              <Button variant="secondary" onClick={() => send('email')} disabled={mutation.isPending}>
                Email listing agent
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
