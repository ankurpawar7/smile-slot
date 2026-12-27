// Data-access abstraction. The app talks to a `ClinicRepository` and never cares
// whether the backing store is LocalStorage (zero-config demo) or Supabase.
//
// `getRepository()` picks the implementation: Supabase when both env vars are
// present, otherwise the built-in LocalStorage repository.

import type { Appointment, ClinicSettings } from './types';
import { readJSON, writeJSON } from './storage';
import { SupabaseClinicRepository } from './supabase';
import { getSupabaseClient } from './supabaseClient';

export interface ClinicRepository {
  getSettings(): Promise<ClinicSettings | null>;
  saveSettings(settings: ClinicSettings): Promise<void>;
  listAppointments(): Promise<Appointment[]>;
  createAppointment(appointment: Appointment): Promise<Appointment>;
  updateAppointment(appointment: Appointment): Promise<Appointment>;
  deleteAppointment(id: string): Promise<void>;
}

const SETTINGS_KEY = 'settings';
const APPTS_KEY = 'appointments';

/** Default clinic so the app is usable the instant it loads (demo mode). */
export function defaultSettings(): ClinicSettings {
  return {
    clinicName: 'SmileSlot Dental Clinic',
    doctors: [
      { id: 'doc-1', name: 'Dr. Anjali Mehta' },
      { id: 'doc-2', name: 'Dr. Rohan Sharma' },
    ],
    chairs: [
      { id: 'chair-1', name: 'Chair 1' },
      { id: 'chair-2', name: 'Chair 2' },
    ],
    address: '12 MG Road, Dadar, Mumbai 400014',
    mapsLink: 'https://www.google.com/maps/search/?api=1&query=Dadar%2C%20Mumbai',
    workingOpen: '09:00',
    workingClose: '18:00',
    slotDuration: 30,
    recallPeriodMonths: 6,
    whatsappNumber: '',
  };
}

/** LocalStorage-backed repository used in zero-config demo mode. */
export class LocalClinicRepository implements ClinicRepository {
  async getSettings(): Promise<ClinicSettings | null> {
    return readJSON<ClinicSettings | null>(SETTINGS_KEY, null);
  }

  async saveSettings(settings: ClinicSettings): Promise<void> {
    writeJSON(SETTINGS_KEY, settings);
  }

  async listAppointments(): Promise<Appointment[]> {
    return readJSON<Appointment[]>(APPTS_KEY, []);
  }

  async createAppointment(appointment: Appointment): Promise<Appointment> {
    const all = await this.listAppointments();
    all.push(appointment);
    writeJSON(APPTS_KEY, all);
    return appointment;
  }

  async updateAppointment(appointment: Appointment): Promise<Appointment> {
    const all = await this.listAppointments();
    const idx = all.findIndex((a) => a.id === appointment.id);
    if (idx >= 0) all[idx] = appointment;
    writeJSON(APPTS_KEY, all);
    return appointment;
  }

  async deleteAppointment(id: string): Promise<void> {
    const all = await this.listAppointments();
    writeJSON(
      APPTS_KEY,
      all.filter((a) => a.id !== id),
    );
  }
}

let cached: ClinicRepository | null = null;

/** Returns the active repository, creating it once per session. */
export function getRepository(): ClinicRepository {
  if (cached) return cached;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (url && key) {
    // Cloud mode: persist to Supabase (RLS-enforced). Client constructed only
    // when both keys are present, so zero-config demo mode never touches it.
    cached = new SupabaseClinicRepository(getSupabaseClient());
  } else {
    cached = new LocalClinicRepository();
  }
  return cached;
}

/** True when running against Supabase instead of LocalStorage. */
export function isCloudMode(): boolean {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
}
