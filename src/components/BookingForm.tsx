import { useMemo, useRef, useState, type FormEvent } from 'react';
import { TREATMENT_TAGS, type AppointmentStatus, type TreatmentTag } from '../lib/types';
import { generateSlots } from '../lib/slots';
import { useClinic } from '../context/AppContext';
import { Button, Input, Label, Select } from './ui';
import { todayISO } from '../lib/date';
import { isValidIndianMobile } from '../lib/whatsapp';

const INITIAL_STATUS: AppointmentStatus = 'Booked';

export function BookingForm() {
  const { settings, addAppointment, mode } = useClinic();

  const slots = useMemo(
    () => generateSlots(settings.workingOpen, settings.workingClose, settings.slotDuration),
    [settings.workingOpen, settings.workingClose, settings.slotDuration],
  );

  const [patientName, setPatientName] = useState('');
  const [mobile, setMobile] = useState('');
  const [doctorId, setDoctorId] = useState(settings.doctors[0]?.id ?? '');
  const [chairId, setChairId] = useState(settings.chairs[0]?.id ?? '');
  const [date, setDate] = useState(todayISO());
  const [startTime, setStartTime] = useState(slots[0]?.start ?? '09:00');
  const [treatment, setTreatment] = useState<TreatmentTag>('Consultation');
  const [recallDate, setRecallDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const reset = () => {
    setPatientName('');
    setMobile('');
    setRecallDate('');
    setError(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    setSuccess(null);

    if (!patientName.trim()) return setError('Patient name is required.');
    if (!isValidIndianMobile(mobile)) {
      return setError('Enter a valid 10-digit Indian mobile number.');
    }
    if (!doctorId || !chairId) return setError('Select a doctor and a chair.');
    if (!startTime) return setError('Select a time slot.');

    const bookedName = patientName.trim();
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const result = await addAppointment({
        patientName: bookedName,
        mobile: mobile.trim(),
        doctorId,
        chairId,
        date,
        startTime,
        durationMin: settings.slotDuration,
        treatment,
        status: INITIAL_STATUS,
        recallDate: recallDate || null,
      });

      if (!result.ok) {
        const c = result.conflict;
        const doc = settings.doctors.find((d) => d.id === c.doctorId);
        const ch = settings.chairs.find((x) => x.id === c.chairId);
        const who = doc?.name ?? ch?.name ?? 'that slot';
        setError(
          `Double-booking prevented: ${who} is already booked at ${c.startTime} on ${c.date}.`,
        );
        return;
      }

      reset();
      setSuccess(`Booked ${bookedName} at ${startTime}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save the appointment.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label>Patient Name</Label>
          <Input
            aria-label="Patient Name"
            placeholder="e.g. Aarav Patel"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
          />
        </div>
        <div>
          <Label>Mobile (10-digit)</Label>
          <Input
            aria-label="Mobile"
            inputMode="tel"
            placeholder="9820112345"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
          />
        </div>
        <div>
          <Label>Doctor</Label>
          <Select
            aria-label="Doctor"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
          >
            {settings.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Chair</Label>
          <Select
            aria-label="Chair"
            value={chairId}
            onChange={(e) => setChairId(e.target.value)}
          >
            {settings.chairs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Date</Label>
          <Input aria-label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label>Time Slot ({settings.slotDuration} min)</Label>
          <Select
            aria-label="Time Slot"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          >
            {slots.map((s) => (
              <option key={s.start} value={s.start}>
                {s.start} – {s.end}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Treatment Tag</Label>
          <Select
            aria-label="Treatment Tag"
            value={treatment}
            onChange={(e) => setTreatment(e.target.value as TreatmentTag)}
          >
            {TREATMENT_TAGS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Custom Recall / Follow-up (optional)</Label>
          <Input
            aria-label="Custom Recall Date"
            type="date"
            value={recallDate}
            onChange={(e) => setRecallDate(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200">
          {success}
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Booking…' : 'Book Appointment'}
        </Button>
        <span className="text-xs text-slate-400">
          {mode === 'local' ? 'Demo mode · saved to this device' : 'Cloud mode · saved to Supabase'}
        </span>
      </div>
    </form>
  );
}
