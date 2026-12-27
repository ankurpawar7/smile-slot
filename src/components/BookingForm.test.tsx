import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ClinicProvider } from '../context/AppContext';
import { BookingForm } from './BookingForm';

function renderBookingForm() {
  return render(
    <ClinicProvider>
      <BookingForm />
    </ClinicProvider>,
  );
}

async function fillPatient(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.type(screen.getByLabelText('Patient Name'), name);
  await user.type(screen.getByLabelText('Mobile'), '9820112345');
}

async function submitBooking(user: ReturnType<typeof userEvent.setup>) {
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-01-15' } });
  await user.click(screen.getByRole('button', { name: 'Book Appointment' }));
}

describe('BookingForm', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('books a patient and persists the appointment in demo mode', async () => {
    const user = userEvent.setup();
    renderBookingForm();

    await waitFor(() => expect(screen.getByLabelText('Doctor')).toHaveValue('doc-1'));
    await fillPatient(user, 'Aarav Patel');
    fireEvent.change(screen.getByLabelText('Custom Recall Date'), {
      target: { value: '2026-07-15' },
    });
    await submitBooking(user);

    expect(await screen.findByText('Booked Aarav Patel at 09:00.')).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem('smileslot:appointments') ?? '[]') as Array<
      Record<string, unknown>
    >;
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      patientName: 'Aarav Patel',
      mobile: '9820112345',
      doctorId: 'doc-1',
      chairId: 'chair-1',
      date: '2026-01-15',
      startTime: '09:00',
      recallDate: '2026-07-15',
      status: 'Booked',
    });
  });

  it('rejects a second overlapping booking for the same doctor and chair', async () => {
    const user = userEvent.setup();
    renderBookingForm();

    await waitFor(() => expect(screen.getByLabelText('Doctor')).toHaveValue('doc-1'));
    await fillPatient(user, 'First Patient');
    await submitBooking(user);
    expect(await screen.findByText('Booked First Patient at 09:00.')).toBeInTheDocument();

    await fillPatient(user, 'Second Patient');
    await submitBooking(user);

    expect(await screen.findByText(/Double-booking prevented/)).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem('smileslot:appointments') ?? '[]') as unknown[];
    expect(stored).toHaveLength(1);
  });

  it('shows validation feedback for an invalid Indian mobile number', async () => {
    const user = userEvent.setup();
    renderBookingForm();

    await user.type(screen.getByLabelText('Patient Name'), 'Aarav Patel');
    await user.type(screen.getByLabelText('Mobile'), '12345');
    await user.click(screen.getByRole('button', { name: 'Book Appointment' }));

    expect(await screen.findByText(/valid 10-digit Indian mobile/)).toBeInTheDocument();
  });
});
