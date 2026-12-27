import type { Appointment, ClinicSettings } from '../lib/types';
import { bookingLinkFor, recallLinkFor, reminderLinkFor } from '../lib/whatsapp';

/**
 * One-tap WhatsApp click-to-chat actions for an appointment. Every link uses the
 * free wa.me deep-link format (no paid Cloud API).
 */
export function WhatsAppActions({
  settings,
  appt,
  compact = false,
}: {
  settings: ClinicSettings;
  appt: Appointment;
  compact?: boolean;
}) {
  const confirmation = bookingLinkFor(settings, appt);
  const reminder24 = reminderLinkFor(settings, appt, '24h');
  const reminderToday = reminderLinkFor(settings, appt, 'same-day');
  const recall = recallLinkFor(settings, appt);

  const base =
    'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition';
  const style = 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100';

  return (
    <div className={`flex flex-wrap gap-2 ${compact ? '' : 'mt-3'}`}>
      <a href={confirmation} target="_blank" rel="noreferrer" className={`${base} ${style}`}>
        📨 Confirm
      </a>
      <a href={reminder24} target="_blank" rel="noreferrer" className={`${base} ${style}`}>
        ⏰ Remind 24h
      </a>
      <a href={reminderToday} target="_blank" rel="noreferrer" className={`${base} ${style}`}>
        🔔 Remind Today
      </a>
      <a href={recall} target="_blank" rel="noreferrer" className={`${base} ${style}`}>
        🦷 6-mo Recall
      </a>
    </div>
  );
}
