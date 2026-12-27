import { describe, it, expect } from 'vitest';
import { generateSlots, overlaps, findConflict, toMinutes, fromMinutes } from './slots';
import type { Appointment } from './types';

function appt(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: overrides.id ?? 'x',
    patientName: 'Test',
    mobile: '9820112345',
    doctorId: 'doc-1',
    chairId: 'chair-1',
    date: '2026-01-15',
    startTime: '10:00',
    durationMin: 30,
    treatment: 'Consultation',
    status: 'Booked',
    createdAt: '2025-07-15T10:00:00.000Z',
    recallDate: null,
    reminded: false,
    ...overrides,
  };
}

describe('toMinutes / fromMinutes', () => {
  it('round-trips times', () => {
    expect(toMinutes('09:30')).toBe(570);
    expect(fromMinutes(570)).toBe('09:30');
    expect(fromMinutes(0)).toBe('00:00');
    expect(fromMinutes(1410)).toBe('23:30');
  });
});

describe('generateSlots', () => {
  it('generates 30-min slots for a 09:00–10:00 window', () => {
    expect(generateSlots('09:00', '10:00', 30)).toEqual([
      { start: '09:00', end: '09:30' },
      { start: '09:30', end: '10:00' },
    ]);
  });

  it('generates 15-min slots for the same window', () => {
    expect(generateSlots('09:00', '10:00', 15)).toHaveLength(4);
  });

  it('returns [] when close <= open', () => {
    expect(generateSlots('18:00', '09:00', 30)).toEqual([]);
  });

  it('returns [] for an invalid duration', () => {
    expect(generateSlots('09:00', '10:00', 20 as unknown as 15)).toEqual([]);
  });
});

describe('overlaps', () => {
  it('detects identical start/end as overlapping', () => {
    expect(overlaps('09:00', 30, '09:00', 30)).toBe(true);
  });

  it('detects adjacent (non-overlapping) slots', () => {
    expect(overlaps('09:00', 30, '09:30', 30)).toBe(false);
  });

  it('detects a partial overlap', () => {
    expect(overlaps('09:00', 30, '09:15', 30)).toBe(true);
  });

  it('handles mismatched durations (30 vs 15)', () => {
    expect(overlaps('09:00', 30, '09:15', 15)).toBe(true);
    expect(overlaps('09:00', 15, '09:30', 30)).toBe(false);
  });
});

describe('findConflict', () => {
  const existing = [
    appt({ id: 'a', doctorId: 'doc-1', chairId: 'chair-1', date: '2026-01-15', startTime: '10:00' }),
  ];

  it('flags a clash on the same chair at the same time', () => {
    const clash = findConflict(existing, {
      date: '2026-01-15',
      startTime: '10:00',
      durationMin: 30,
      doctorId: 'doc-2',
      chairId: 'chair-1',
    });
    expect(clash?.id).toBe('a');
  });

  it('flags a clash on the same doctor at a different chair', () => {
    const clash = findConflict(existing, {
      date: '2026-01-15',
      startTime: '10:00',
      durationMin: 30,
      doctorId: 'doc-1',
      chairId: 'chair-2',
    });
    expect(clash?.id).toBe('a');
  });

  it('allows a different doctor AND different chair', () => {
    const clash = findConflict(existing, {
      date: '2026-01-15',
      startTime: '10:00',
      durationMin: 30,
      doctorId: 'doc-2',
      chairId: 'chair-2',
    });
    expect(clash).toBeNull();
  });

  it('allows the same chair at a different time', () => {
    const clash = findConflict(existing, {
      date: '2026-01-15',
      startTime: '11:00',
      durationMin: 30,
      doctorId: 'doc-2',
      chairId: 'chair-1',
    });
    expect(clash).toBeNull();
  });

  it('allows the same doctor/chair on a different date', () => {
    const clash = findConflict(existing, {
      date: '2026-01-16',
      startTime: '10:00',
      durationMin: 30,
      doctorId: 'doc-1',
      chairId: 'chair-1',
    });
    expect(clash).toBeNull();
  });

  it('ignores cancelled appointments', () => {
    const cancelled = [appt({ id: 'c', status: 'Cancelled', startTime: '10:00' })];
    const clash = findConflict(cancelled, {
      date: '2026-01-15',
      startTime: '10:00',
      durationMin: 30,
      doctorId: 'doc-1',
      chairId: 'chair-1',
    });
    expect(clash).toBeNull();
  });

  it('ignores the appointment being edited (excludeId)', () => {
    const clash = findConflict(existing, {
      date: '2026-01-15',
      startTime: '10:00',
      durationMin: 30,
      doctorId: 'doc-1',
      chairId: 'chair-1',
    }, 'a');
    expect(clash).toBeNull();
  });
});
