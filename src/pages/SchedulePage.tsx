import { useMemo, useState } from 'react';
import { useClinic } from '../context/AppContext';
import { generateSlots, overlaps } from '../lib/slots';
import { todayISO } from '../lib/date';
import { Badge, Card, Label, SectionTitle, Select } from '../components/ui';
import { AppointmentCard } from '../components/AppointmentCard';

export function SchedulePage() {
  const { settings, appointments } = useClinic();
  const [date, setDate] = useState(todayISO());
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [chairFilter, setChairFilter] = useState('all');

  const slots = useMemo(
    () => generateSlots(settings.workingOpen, settings.workingClose, settings.slotDuration),
    [settings.workingOpen, settings.workingClose, settings.slotDuration],
  );

  const dayAppointments = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.date === date &&
          (doctorFilter === 'all' || a.doctorId === doctorFilter) &&
          (chairFilter === 'all' || a.chairId === chairFilter),
      ),
    [appointments, date, doctorFilter, chairFilter],
  );

  // Cancelled appointments remain visible in their own section, but do not
  // occupy a slot or count as booked.
  const activeDayAppointments = useMemo(
    () => dayAppointments.filter((a) => a.status !== 'Cancelled'),
    [dayAppointments],
  );
  const cancelledDayAppointments = useMemo(
    () => dayAppointments.filter((a) => a.status === 'Cancelled'),
    [dayAppointments],
  );

  const appointmentsForSlot = (start: string) =>
    activeDayAppointments.filter((a) =>
      overlaps(a.startTime, a.durationMin, start, settings.slotDuration),
    );

  const openCount = slots.filter((slot) => appointmentsForSlot(slot.start).length === 0).length;
  const bookedCount = activeDayAppointments.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle>Today's Schedule & Status Board</SectionTitle>
        <div className="flex gap-2 text-xs">
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-700">
            {openCount} open
          </span>
          <span className="rounded-full bg-sky-100 px-2.5 py-1 font-semibold text-sky-700">
            {bookedCount} booked
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label>Date</Label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <div>
          <Label>Doctor</Label>
          <Select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)}>
            <option value="all">All doctors</option>
            {settings.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Chair</Label>
          <Select value={chairFilter} onChange={(e) => setChairFilter(e.target.value)}>
            <option value="all">All chairs</option>
            {settings.chairs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {slots.map((slot) => {
          const slotAppts = appointmentsForSlot(slot.start);
          if (slotAppts.length === 0) {
            return (
              <Card key={slot.start} className="p-4 opacity-80">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-700">
                    {slot.start} – {slot.end}
                  </p>
                  <Badge status="Open" />
                </div>
                <p className="mt-1 text-xs text-slate-400">Available</p>
              </Card>
            );
          }

          const startingAppts = slotAppts.filter((a) => a.startTime === slot.start);
          const continuingAppts = slotAppts.filter((a) => a.startTime !== slot.start);
          return (
            <div key={slot.start} className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <p className="text-xs font-semibold text-slate-500">
                  {slot.start} – {slot.end}
                </p>
              </div>
              {startingAppts.map((a) => (
                <AppointmentCard key={a.id} appt={a} />
              ))}
              {continuingAppts.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-800 ring-1 ring-amber-200"
                >
                  Occupied by {a.patientName} · started {a.startTime} · {a.durationMin} min
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {cancelledDayAppointments.length > 0 && (
        <section className="space-y-3" aria-label="Cancelled appointments">
          <h3 className="text-sm font-bold text-slate-600">Cancelled</h3>
          {cancelledDayAppointments.map((a) => (
            <AppointmentCard key={a.id} appt={a} />
          ))}
        </section>
      )}
    </div>
  );
}
