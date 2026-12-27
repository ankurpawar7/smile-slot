import { useMemo, useState } from 'react';
import { useClinic } from '../context/AppContext';
import { getRecallCandidates } from '../lib/recalls';
import { formatDateLong, todayISO } from '../lib/date';
import { recallLinkFor } from '../lib/whatsapp';
import { Button, Card, Label, SectionTitle } from '../components/ui';

export function RecallsPage() {
  const { settings, appointments, markReminded } = useClinic();
  const [asOf, setAsOf] = useState(todayISO());

  const candidates = useMemo(
    () => getRecallCandidates(appointments, asOf, settings),
    [appointments, asOf, settings],
  );

  return (
    <div className="space-y-5">
      <SectionTitle>Recall Due Tracker</SectionTitle>
      <p className="text-sm text-slate-500">
        Patients due for their {settings.recallPeriodMonths}-month scaling / check-up (or custom
        follow-up). As of: {formatDateLong(asOf)}.
      </p>

      <div className="w-48">
        <Label>Check due as of</Label>
        <input
          type="date"
          value={asOf}
          onChange={(e) => setAsOf(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </div>

      {candidates.length === 0 ? (
        <Card className="p-6 text-center text-sm text-slate-500">
          🎉 No recalls due as of {formatDateLong(asOf)}.
        </Card>
      ) : (
        <div className="space-y-3">
          {candidates.map((c) => {
            const doctor = settings.doctors.find((d) => d.id === c.doctorId);
            const link = recallLinkFor(settings, c.appointment);
            return (
              <Card key={c.appointment.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-base font-bold text-slate-800">{c.patientName}</p>
                  <p className="text-sm text-slate-500">
                    {c.mobile} · {doctor?.name ?? '—'}
                  </p>
                  <p className="mt-1 text-xs font-medium text-brand-700">
                    Due: {formatDateLong(c.recallDate)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a href={link} target="_blank" rel="noreferrer">
                    <Button variant="secondary">🦷 Send WhatsApp Recall</Button>
                  </a>
                  <Button variant="ghost" onClick={() => void markReminded(c.appointment.id)}>
                    Mark Reminded
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
