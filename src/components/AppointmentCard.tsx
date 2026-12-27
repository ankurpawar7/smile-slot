import { useState } from 'react';
import type { Appointment, AppointmentStatus } from '../lib/types';
import { APPOINTMENT_STATUSES } from '../lib/types';
import { useClinic } from '../context/AppContext';
import { Badge, Button, Select } from './ui';
import { WhatsAppActions } from './WhatsAppActions';

export function AppointmentCard({ appt }: { appt: Appointment }) {
  const { settings, setStatus, deleteAppointment } = useClinic();
  const [statusError, setStatusError] = useState<string | null>(null);
  const doctor = settings.doctors.find((d) => d.id === appt.doctorId);
  const chair = settings.chairs.find((c) => c.id === appt.chairId);

  const changeStatus = async (status: AppointmentStatus) => {
    try {
      await setStatus(appt.id, status);
      setStatusError(null);
    } catch (cause) {
      setStatusError(cause instanceof Error ? cause.message : 'Unable to update status.');
    }
  };

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-bold text-slate-800">{appt.patientName}</p>
          <p className="text-sm text-slate-500">
            {appt.mobile} · {appt.treatment}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {appt.startTime} · {doctor?.name ?? '—'} · {chair?.name ?? '—'}
          </p>
        </div>
        <Badge status={appt.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="text-xs font-medium text-slate-500">Status</label>
        <Select
          aria-label={`Status for ${appt.patientName}`}
          value={appt.status}
          onChange={(e) => void changeStatus(e.target.value as AppointmentStatus)}
          className="w-auto py-1.5"
        >
          {APPOINTMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Button
          variant="ghost"
          className="px-2 py-1.5 text-rose-600 hover:bg-rose-50"
          onClick={() => void deleteAppointment(appt.id)}
        >
          Delete
        </Button>
      </div>
      {statusError && (
        <p role="alert" className="mt-2 text-sm font-medium text-rose-600">
          {statusError}
        </p>
      )}

      <WhatsAppActions settings={settings} appt={appt} />
    </div>
  );
}
