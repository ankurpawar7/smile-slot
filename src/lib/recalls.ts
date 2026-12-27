// 6-month recall / due-date calculations and the due-tracker query.
// Pure functions over "YYYY-MM-DD" strings.

import type { Appointment, ClinicSettings } from './types';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parse(date: string): [number, number, number] {
  const [y, m, d] = date.split('-').map(Number);
  return [y, m, d];
}

/**
 * Add whole months to a "YYYY-MM-DD" date, clamping the day to the last valid
 * day of the resulting month (e.g. 31 Jan + 1 month -> 28/29 Feb).
 */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = parse(date);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1; // 1..12
  const lastDay = new Date(ny, nm, 0).getDate();
  const nd = Math.min(d, lastDay);
  return `${ny}-${pad2(nm)}-${pad2(nd)}`;
}

/**
 * The date a patient is next due:
 *  - If a custom `recallDate` is set on the appointment, that is the due date.
 *  - Otherwise it is the appointment date + the clinic's recall period (6 mo).
 */
export function recallDateFor(appt: Appointment, settings: ClinicSettings): string {
  if (appt.recallDate) return appt.recallDate;
  return addMonths(appt.date, settings.recallPeriodMonths);
}

/** Has the recall become due as of `asOf` (and not already been reminded)? */
export function isRecallDue(
  appt: Appointment,
  asOf: string,
  settings: ClinicSettings,
): boolean {
  if (appt.status === 'Cancelled') return false;
  if (appt.reminded) return false;
  const due = recallDateFor(appt, settings);
  return asOf >= due;
}

export interface RecallCandidate {
  appointment: Appointment;
  recallDate: string;
  patientName: string;
  mobile: string;
  doctorId: string;
}

/** All patients due for a recall as of `asOf`, sorted by due date ascending. */
export function getRecallCandidates(
  appointments: Appointment[],
  asOf: string,
  settings: ClinicSettings,
): RecallCandidate[] {
  return appointments
    .filter((a) => isRecallDue(a, asOf, settings))
    .map((a) => ({
      appointment: a,
      recallDate: recallDateFor(a, settings),
      patientName: a.patientName,
      mobile: a.mobile,
      doctorId: a.doctorId,
    }))
    .sort((a, b) => a.recallDate.localeCompare(b.recallDate));
}
