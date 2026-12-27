import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the zero-config booking shell without Supabase credentials', async () => {
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Fast Receptionist Booking' }),
    ).toBeInTheDocument();
    expect(screen.getByText('SmileSlot Dental Clinic')).toBeInTheDocument();
    expect(screen.getByText(/Demo mode · saved to this device/)).toBeInTheDocument();
  });
});
