import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ClinicProvider } from '../context/AppContext';
import { todayISO } from '../lib/date';
import { defaultSettings } from '../lib/repository';
import type { Appointment } from '../lib/types';
import { SchedulePage } from './SchedulePage';

function appointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: 'appointment-1',
    patientName: 'Patient',
    mobile: '9820112345',
    doctorId: 'doc-1',
    chairId: 'chair-1',
    date: todayISO(),
    startTime: '09:00',
    durationMin: 30,
    treatment: 'Scaling',
    status: 'Booked',
    createdAt: '2026-01-01T09:00:00.000Z',
    recallDate: null,
    reminded: false,
    ...overrides,
  };
}

describe('SchedulePage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('releases cancelled slots and keeps wa.me actions on the card', async () => {
    localStorage.setItem(
      'smileslot:appointments',
      JSON.stringify([appointment({ id: 'cancelled-1', patientName: 'Cancelled Patient', status: 'Cancelled' })]),
    );

    render(
      <ClinicProvider>
        <SchedulePage />
      </ClinicProvider>,
    );

    expect(await screen.findByText('Cancelled Patient')).toBeInTheDocument();
    expect(screen.getByText('18 open')).toBeInTheDocument();
    expect(screen.getByText('0 booked')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Confirm/ })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/919820112345?text='),
    );
  });

  it('marks every slot covered by a longer appointment as occupied', async () => {
    localStorage.setItem(
      'smileslot:settings',
      JSON.stringify({ ...defaultSettings(), slotDuration: 15 }),
    );
    localStorage.setItem(
      'smileslot:appointments',
      JSON.stringify([appointment({ patientName: 'Long Patient', durationMin: 30 })]),
    );

    render(
      <ClinicProvider>
        <SchedulePage />
      </ClinicProvider>,
    );

    expect(await screen.findByText('Long Patient')).toBeInTheDocument();
    // 36 fifteen-minute slots; the 30-minute appointment covers two.
    expect(screen.getByText('34 open')).toBeInTheDocument();
    expect(screen.getByText('1 booked')).toBeInTheDocument();
    expect(screen.getByText(/Occupied by Long Patient/)).toBeInTheDocument();
  });
});
