import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  Appointment,
  AppointmentStatus,
  ClinicSettings,
  NewAppointmentInput,
} from '../lib/types';
import {
  defaultSettings,
  getRepository,
  isCloudMode,
  type ClinicRepository,
} from '../lib/repository';
import { findConflict } from '../lib/slots';
import { newId } from '../lib/id';

export type AddResult =
  | { ok: true; appointment: Appointment }
  | { ok: false; conflict: Appointment };

interface ClinicContextValue {
  settings: ClinicSettings;
  appointments: Appointment[];
  mode: 'local' | 'supabase';
  loading: boolean;
  saveSettings: (settings: ClinicSettings) => Promise<void>;
  addAppointment: (input: NewAppointmentInput) => Promise<AddResult>;
  updateAppointment: (appointment: Appointment) => Promise<void>;
  setStatus: (id: string, status: AppointmentStatus) => Promise<void>;
  markReminded: (id: string) => Promise<void>;
  deleteAppointment: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const ClinicContext = createContext<ClinicContextValue | null>(null);

export function ClinicProvider({ children }: { children: ReactNode }) {
  const repo: ClinicRepository = useMemo(() => getRepository(), []);
  const [settings, setSettings] = useState<ClinicSettings>(() => defaultSettings());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [storedSettings, storedAppointments] = await Promise.all([
      repo.getSettings(),
      repo.listAppointments(),
    ]);
    if (storedSettings) setSettings(storedSettings);
    setAppointments(storedAppointments);
    setLoading(false);
  }, [repo]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const saveSettings = useCallback(
    async (next: ClinicSettings) => {
      await repo.saveSettings(next);
      setSettings(next);
    },
    [repo],
  );

  const addAppointment = useCallback(
    async (input: NewAppointmentInput): Promise<AddResult> => {
      const conflict = findConflict(appointments, {
        date: input.date,
        startTime: input.startTime,
        durationMin: input.durationMin,
        doctorId: input.doctorId,
        chairId: input.chairId,
      });
      if (conflict) return { ok: false, conflict };

      const appointment: Appointment = {
        ...input,
        id: newId(),
        createdAt: new Date().toISOString(),
        reminded: false,
      };
      const saved = await repo.createAppointment(appointment);
      setAppointments((prev) => [...prev, saved]);
      return { ok: true, appointment: saved };
    },
    [appointments, repo],
  );

  const updateAppointment = useCallback(
    async (appointment: Appointment) => {
      const saved = await repo.updateAppointment(appointment);
      setAppointments((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
    },
    [repo],
  );

  const setStatus = useCallback(
    async (id: string, status: AppointmentStatus) => {
      const current = appointments.find((a) => a.id === id);
      if (!current) return;
      if (current.status === 'Cancelled' && status !== 'Cancelled') {
        const conflict = findConflict(
          appointments,
          {
            date: current.date,
            startTime: current.startTime,
            durationMin: current.durationMin,
            doctorId: current.doctorId,
            chairId: current.chairId,
          },
          current.id,
        );
        if (conflict) {
          throw new Error(
            `Double-booking prevented: this slot is already occupied by ${conflict.patientName}.`,
          );
        }
      }
      await updateAppointment({ ...current, status });
    },
    [appointments, updateAppointment],
  );

  const markReminded = useCallback(
    async (id: string) => {
      const current = appointments.find((a) => a.id === id);
      if (!current) return;
      await updateAppointment({ ...current, reminded: true });
    },
    [appointments, updateAppointment],
  );

  const deleteAppointment = useCallback(
    async (id: string) => {
      await repo.deleteAppointment(id);
      setAppointments((prev) => prev.filter((a) => a.id !== id));
    },
    [repo],
  );

  const value: ClinicContextValue = {
    settings,
    appointments,
    mode: isCloudMode() ? 'supabase' : 'local',
    loading,
    saveSettings,
    addAppointment,
    updateAppointment,
    setStatus,
    markReminded,
    deleteAppointment,
    refresh,
  };

  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>;
}

export function useClinic(): ClinicContextValue {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within a ClinicProvider');
  return ctx;
}
