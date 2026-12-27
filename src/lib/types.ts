// Domain model for SmileSlot. These types are shared by the pure logic
// modules (whatsapp / slots / recalls), the data layer, and the UI.

export type SlotDuration = 15 | 30;

export const TREATMENT_TAGS = [
  'Consultation',
  'Scaling',
  'RCT',
  'Extraction',
  'Braces/Aligner',
  'Follow-up',
] as const;
export type TreatmentTag = (typeof TREATMENT_TAGS)[number];

export const APPOINTMENT_STATUSES = [
  'Booked',
  'Arrived',
  'In-Chair',
  'Completed',
  'No-Show',
  'Cancelled',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

/** A doctor (or any bookable provider) at the clinic. */
export interface Doctor {
  id: string;
  name: string;
}

/** A physical treatment chair/room. */
export interface Chair {
  id: string;
  name: string;
}

export interface ClinicSettings {
  clinicName: string;
  doctors: Doctor[];
  chairs: Chair[];
  address: string;
  mapsLink: string;
  workingOpen: string; // "HH:mm"
  workingClose: string; // "HH:mm"
  slotDuration: SlotDuration;
  recallPeriodMonths: number; // default 6
  whatsappNumber: string; // clinic wa.me number (optional)
}

export interface Appointment {
  id: string;
  patientName: string;
  mobile: string; // stored as entered; normalize for wa.me at runtime
  doctorId: string;
  chairId: string;
  date: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  durationMin: SlotDuration;
  treatment: TreatmentTag;
  status: AppointmentStatus;
  createdAt: string; // ISO timestamp
  /** Custom follow-up date ("YYYY-MM-DD"). When null, the 6-month rule applies. */
  recallDate: string | null;
  reminded: boolean;
}

/** Shape used when creating a new appointment from the booking form. */
export type NewAppointmentInput = Omit<Appointment, 'id' | 'createdAt' | 'reminded'>;
