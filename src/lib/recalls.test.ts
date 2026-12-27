import { describe, it, expect } from 'vitest';
import { addMonths, recallDateFor, isRecallDue, getRecallCandidates } from './recalls';
import type { Appointment, ClinicSettings } from './types';

const settings: ClinicSettings = {
  clinicName: 'SmileSlot',
  doctors: [{ id: 'doc-1', name: 'Dr. A' }],
  chairs: [{ id: 'chair-1', name: 'Chair 1' }],
  address: '',
  mapsLink: '',
  workingOpen: '09:00',
  workingClose: '18:00',
  slotDuration: 30,
  recallPeriodMonths: 6,
  whatsappNumber: '',
};

function appt(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: 'a',
    patientName: 'Ravi',
    mobile: '9820112345',
    doctorId: 'doc-1',
    chairId: 'chair-1',
    date: '2025-07-15',
    startTime: '10:00',
    durationMin: 30,
    treatment: 'Scaling',
    status: 'Completed',
    createdAt: '2025-07-15T10:00:00.000Z',
    recallDate: null,
    reminded: false,
    ...overrides,
  };
}

describe('addMonths', () => {
  it('adds months to a normal date', () => {
    expect(addMonths('2025-07-15', 6)).toBe('2026-01-15');
  });

  it('clamps the day for month-end overflow (Jan 31 + 1 -> Feb 28)', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });

  it('clamps correctly across a leap year (Jan 31 + 1 in 2024 -> Feb 29)', () => {
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
  });

  it('handles year rollover', () => {
    expect(addMonths('2025-11-10', 3)).toBe('2026-02-10');
  });
});

describe('recallDateFor', () => {
  it('uses the clinic recall period when no custom date is set', () => {
    expect(recallDateFor(appt(), settings)).toBe('2026-01-15');
  });

  it('honors a custom recall date', () => {
    expect(recallDateFor(appt({ recallDate: '2025-09-01' }), settings)).toBe('2025-09-01');
  });
});

describe('isRecallDue', () => {
  it('is due when asOf >= recall date', () => {
    expect(isRecallDue(appt(), '2026-01-15', settings)).toBe(true);
    expect(isRecallDue(appt(), '2026-02-01', settings)).toBe(true);
  });

  it('is not due before the recall date', () => {
    expect(isRecallDue(appt(), '2026-01-14', settings)).toBe(false);
  });

  it('is never due when reminded', () => {
    expect(isRecallDue(appt({ reminded: true }), '2026-03-01', settings)).toBe(false);
  });

  it('is never due for cancelled appointments', () => {
    expect(isRecallDue(appt({ status: 'Cancelled' }), '2026-03-01', settings)).toBe(false);
  });

  it('respects a custom recall date', () => {
    expect(isRecallDue(appt({ recallDate: '2025-09-01' }), '2025-09-01', settings)).toBe(true);
    expect(isRecallDue(appt({ recallDate: '2025-09-01' }), '2025-08-31', settings)).toBe(false);
  });
});

describe('getRecallCandidates', () => {
  const appointments: Appointment[] = [
    appt({ id: 'early', date: '2025-01-15' }), // due 2025-07-15
    appt({ id: 'late', date: '2025-06-15' }), // due 2025-12-15
    appt({ id: 'reminded', date: '2025-01-15', reminded: true }), // excluded
    appt({ id: 'future', date: '2025-12-01' }), // due 2026-06-01
    appt({ id: 'cancelled', date: '2025-01-15', status: 'Cancelled' }), // excluded
  ];

  it('returns only due, non-reminded, non-cancelled patients sorted by due date', () => {
    const result = getRecallCandidates(appointments, '2025-08-01', settings);
    const ids = result.map((r) => r.appointment.id);
    expect(ids).toContain('early');
    expect(ids).not.toContain('reminded');
    expect(ids).not.toContain('cancelled');
    expect(ids).not.toContain('late');
    expect(ids).not.toContain('future');
    expect(result[0].appointment.id).toBe('early');
    expect(result[0].recallDate).toBe('2025-07-15');
  });

  it('returns more candidates as asOf advances', () => {
    const result = getRecallCandidates(appointments, '2026-01-01', settings);
    const ids = result.map((r) => r.appointment.id);
    expect(ids).toContain('early');
    expect(ids).toContain('late');
    expect(ids).not.toContain('future');
  });
});
