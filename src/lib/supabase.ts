// Supabase-backed implementation of ClinicRepository.
//
// This is only instantiated when VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY are
// present (see getRepository in ./repository). The zero-config demo path never
// constructs it, so the app works offline with no backend. See
// supabase/migrations/0001_init.sql for the schema + Row-Level Security.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Appointment, ClinicSettings, SlotDuration } from './types';
import type { ClinicRepository } from './repository';
import { readJSON, writeJSON } from './storage';

// Single-row clinic settings table id (kept constant so upserts are stable
// without needing an auth lookup on the client).
const CLINIC_ID = '00000000-0000-0000-0000-000000000001';
const CACHE_SETTINGS_KEY = 'cloud:settings';
const CACHE_APPOINTMENTS_KEY = 'cloud:appointments';

/** Only network failures may fall back to a cached patient-data snapshot. */
function isNetworkError(error: { message?: string; status?: number } | null): boolean {
  if (!error) return true;
  if (typeof error.status === 'number' && error.status >= 400) return false;
  return error.status === 0 || /fetch|network|offline|timeout/i.test(error.message ?? '');
}

interface ClinicRow {
  id: string;
  clinic_name: string;
  address: string;
  maps_link: string;
  working_open: string;
  working_close: string;
  slot_duration: number;
  recall_period_months: number;
  whatsapp_number: string;
  doctors: { id: string; name: string }[];
  chairs: { id: string; name: string }[];
}

interface AppointmentRow {
  id: string;
  patient_name: string;
  mobile: string;
  doctor_id: string;
  chair_id: string;
  date: string;
  start_time: string;
  duration_min: number;
  treatment: string;
  status: string;
  recall_date: string | null;
  reminded: boolean;
  created_at: string;
}

function toHHMM(time: string): string {
  return time.slice(0, 5);
}

function rowToSettings(r: ClinicRow): ClinicSettings {
  return {
    clinicName: r.clinic_name,
    address: r.address,
    mapsLink: r.maps_link,
    workingOpen: toHHMM(r.working_open),
    workingClose: toHHMM(r.working_close),
    slotDuration: (r.slot_duration === 15 ? 15 : 30) as SlotDuration,
    recallPeriodMonths: r.recall_period_months,
    whatsappNumber: r.whatsapp_number,
    doctors: r.doctors ?? [],
    chairs: r.chairs ?? [],
  };
}

function settingsToRow(s: ClinicSettings): ClinicRow {
  return {
    id: CLINIC_ID,
    clinic_name: s.clinicName,
    address: s.address,
    maps_link: s.mapsLink,
    working_open: s.workingOpen,
    working_close: s.workingClose,
    slot_duration: s.slotDuration,
    recall_period_months: s.recallPeriodMonths,
    whatsapp_number: s.whatsappNumber,
    doctors: s.doctors,
    chairs: s.chairs,
  };
}

function rowToAppointment(r: AppointmentRow): Appointment {
  return {
    id: r.id,
    patientName: r.patient_name,
    mobile: r.mobile,
    doctorId: r.doctor_id,
    chairId: r.chair_id,
    date: r.date,
    startTime: toHHMM(r.start_time),
    durationMin: (r.duration_min === 15 ? 15 : 30) as SlotDuration,
    treatment: r.treatment as Appointment['treatment'],
    status: r.status as Appointment['status'],
    recallDate: r.recall_date,
    reminded: r.reminded,
    createdAt: r.created_at,
  };
}

function appointmentToRow(a: Appointment): AppointmentRow {
  return {
    id: a.id,
    patient_name: a.patientName,
    mobile: a.mobile,
    doctor_id: a.doctorId,
    chair_id: a.chairId,
    date: a.date,
    start_time: a.startTime,
    duration_min: a.durationMin,
    treatment: a.treatment,
    status: a.status,
    recall_date: a.recallDate,
    reminded: a.reminded,
    created_at: a.createdAt,
  };
}

export class SupabaseClinicRepository implements ClinicRepository {
  private client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  private cachedAppointments(): Appointment[] {
    return readJSON<Appointment[]>(CACHE_APPOINTMENTS_KEY, []);
  }

  private cacheAppointment(appointment: Appointment): void {
    const all = this.cachedAppointments().filter((a) => a.id !== appointment.id);
    all.push(appointment);
    writeJSON(CACHE_APPOINTMENTS_KEY, all);
  }

  private removeCachedAppointment(id: string): void {
    writeJSON(
      CACHE_APPOINTMENTS_KEY,
      this.cachedAppointments().filter((a) => a.id !== id),
    );
  }

  async getSettings(): Promise<ClinicSettings | null> {
    const { data, error } = await this.client
      .from('clinics')
      .select('*')
      .eq('id', CLINIC_ID)
      .maybeSingle();
    if (error) {
      if (isNetworkError(error)) return readJSON<ClinicSettings | null>(CACHE_SETTINGS_KEY, null);
      return null;
    }
    if (!data) return null;
    const settings = rowToSettings(data as ClinicRow);
    // Last successful snapshot keeps clinic details available on offline reloads.
    writeJSON(CACHE_SETTINGS_KEY, settings);
    return settings;
  }

  async saveSettings(settings: ClinicSettings): Promise<void> {
    const { error } = await this.client
      .from('clinics')
      .upsert(settingsToRow(settings), { onConflict: 'id' });
    if (error) throw new Error(`Failed to save clinic settings: ${error.message}`);
    writeJSON(CACHE_SETTINGS_KEY, settings);
  }

  async listAppointments(): Promise<Appointment[]> {
    const { data, error } = await this.client
      .from('appointments')
      .select('*')
      .eq('clinic_id', CLINIC_ID)
      .order('date', { ascending: true })
      .order('start_time', { ascending: true });
    if (error) {
      if (isNetworkError(error)) return this.cachedAppointments();
      return [];
    }
    const appointments = ((data ?? []) as AppointmentRow[]).map(rowToAppointment);
    writeJSON(CACHE_APPOINTMENTS_KEY, appointments);
    return appointments;
  }

  async createAppointment(appointment: Appointment): Promise<Appointment> {
    const { data, error } = await this.client
      .from('appointments')
      .insert(appointmentToRow(appointment))
      .select()
      .single();
    if (error || !data) throw new Error(`Failed to create appointment: ${error?.message}`);
    const saved = rowToAppointment(data as AppointmentRow);
    this.cacheAppointment(saved);
    return saved;
  }

  async updateAppointment(appointment: Appointment): Promise<Appointment> {
    const { data, error } = await this.client
      .from('appointments')
      .update(appointmentToRow(appointment))
      .eq('id', appointment.id)
      .select()
      .single();
    if (error || !data) throw new Error(`Failed to update appointment: ${error?.message}`);
    const saved = rowToAppointment(data as AppointmentRow);
    this.cacheAppointment(saved);
    return saved;
  }

  async deleteAppointment(id: string): Promise<void> {
    const { error } = await this.client.from('appointments').delete().eq('id', id);
    if (error) throw new Error(`Failed to delete appointment: ${error.message}`);
    this.removeCachedAppointment(id);
  }
}
