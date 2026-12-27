// Time-slot generation and double-booking conflict detection.
// Pure, dependency-free functions — the heart of the booking safety logic.

import type { Appointment, SlotDuration } from './types';

/** Convert "HH:mm" to minutes since midnight. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Convert minutes since midnight back to "HH:mm". */
export function fromMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface Slot {
  start: string; // "HH:mm"
  end: string; // "HH:mm"
}

/**
 * Generate the list of start/end slots between the clinic's working hours.
 * Returns [] when close <= open or duration is invalid.
 */
export function generateSlots(open: string, close: string, duration: SlotDuration): Slot[] {
  const start = toMinutes(open);
  const end = toMinutes(close);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return [];
  if (end <= start) return [];
  if (duration !== 15 && duration !== 30) return [];

  const slots: Slot[] = [];
  for (let t = start; t + duration <= end; t += duration) {
    slots.push({ start: fromMinutes(t), end: fromMinutes(t + duration) });
  }
  return slots;
}

/**
 * Do two appointments overlap in time? Handles differing durations so a 30-min
 * block can never be clashed by two 15-min bookings (or vice-versa).
 */
export function overlaps(
  aStart: string,
  aDuration: number,
  bStart: string,
  bDuration: number,
): boolean {
  const aStartMin = toMinutes(aStart);
  const aEndMin = aStartMin + aDuration;
  const bStartMin = toMinutes(bStart);
  const bEndMin = bStartMin + bDuration;
  return aStartMin < bEndMin && bStartMin < aEndMin;
}

export interface ConflictInput {
  date: string;
  startTime: string;
  durationMin: number;
  doctorId: string;
  chairId: string;
}

/**
 * Find the first existing appointment that conflicts with the candidate.
 *
 * Two appointments conflict when they share the same date, overlap in time,
 * AND share the same chair OR the same doctor — so a provider can never be
 * booked in two chairs at once, and a chair can never hold two patients.
 *
 * Cancelled appointments free their slot and are ignored.
 */
export function findConflict(
  existing: Appointment[],
  candidate: ConflictInput,
  excludeId?: string,
): Appointment | null {
  for (const appt of existing) {
    if (appt.id === excludeId) continue;
    if (appt.status === 'Cancelled') continue;
    if (appt.date !== candidate.date) continue;
    if (!overlaps(appt.startTime, appt.durationMin, candidate.startTime, candidate.durationMin)) {
      continue;
    }
    if (appt.chairId === candidate.chairId || appt.doctorId === candidate.doctorId) {
      return appt;
    }
  }
  return null;
}
