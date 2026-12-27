import { describe, it, expect } from 'vitest';
import {
  normalizeIndianPhone,
  isValidIndianMobile,
  buildWhatsAppLink,
  bookingConfirmationMessage,
  reminderMessage,
  recallMessage,
  bookingLinkFor,
  reminderLinkFor,
  recallLinkFor,
  WHATSAPP_BASE,
} from './whatsapp';
import type { Appointment, ClinicSettings } from './types';

describe('normalizeIndianPhone', () => {
  it('strips +91, spaces, brackets and dashes', () => {
    expect(normalizeIndianPhone('+91 98201-12345')).toBe('919820112345');
    expect(normalizeIndianPhone('+91 (982) 011-2345')).toBe('919820112345');
  });

  it('strips a leading 0 (national format)', () => {
    expect(normalizeIndianPhone('09820112345')).toBe('919820112345');
  });

  it('prefixes 91 to a bare 10-digit mobile', () => {
    expect(normalizeIndianPhone('9820112345')).toBe('919820112345');
  });

  it('keeps an already-international number unchanged', () => {
    expect(normalizeIndianPhone('919820112345')).toBe('919820112345');
  });

  it('returns empty string for empty input', () => {
    expect(normalizeIndianPhone('')).toBe('');
  });

  it('handles an international prefix followed by a trunk zero', () => {
    expect(normalizeIndianPhone('+91 098201-12345')).toBe('919820112345');
  });
});

describe('isValidIndianMobile', () => {
  it('accepts valid Indian mobile formats', () => {
    expect(isValidIndianMobile('9820112345')).toBe(true);
    expect(isValidIndianMobile('+91 98201-12345')).toBe(true);
    expect(isValidIndianMobile('09820112345')).toBe(true);
  });

  it('rejects invalid lengths and subscriber prefixes', () => {
    expect(isValidIndianMobile('12345')).toBe(false);
    expect(isValidIndianMobile('1234567890')).toBe(false);
  });
});

describe('buildWhatsAppLink', () => {
  it('builds a wa.me deep link with the normalized number', () => {
    const link = buildWhatsAppLink('+91 98201-12345', 'Hello');
    expect(link.startsWith(`${WHATSAPP_BASE}/919820112345?text=`)).toBe(true);
  });

  it('encodes spaces as %20', () => {
    expect(buildWhatsAppLink('9820112345', 'hello world')).toContain('hello%20world');
  });

  it('encodes newlines as %0A, & as %26 and ? as %3F', () => {
    const link = buildWhatsAppLink('9820112345', 'line1\nline2 & ?');
    expect(link).toContain('%0A'); // newline
    expect(link).toContain('%26'); // &
    expect(link).toContain('%3F'); // ?
  });

  it('never emits a raw + in the phone portion', () => {
    const link = buildWhatsAppLink('+91 9820112345', 'x');
    expect(link).not.toContain('wa.me/+');
  });
});

describe('message templates', () => {
  it('booking confirmation includes clinic, doctor, date, time and map link', () => {
    const msg = bookingConfirmationMessage({
      clinicName: 'Smile Clinic',
      doctorName: 'Dr. A',
      date: '2026-01-15',
      time: '10:00',
      mapsLink: 'https://maps.example/x',
      address: '12 MG Road',
    });
    expect(msg).toContain('Smile Clinic');
    expect(msg).toContain('Dr. A');
    expect(msg).toContain('2026-01-15');
    expect(msg).toContain('10:00');
    expect(msg).toContain('https://maps.example/x');
    expect(msg).toContain('12 MG Road');
  });

  it('reminder distinguishes 24h and same-day wording', () => {
    const h = reminderMessage({ clinicName: 'C', doctorName: 'D', date: '2026-01-15', time: '10:00' }, '24h');
    const s = reminderMessage({ clinicName: 'C', doctorName: 'D', date: '2026-01-15', time: '10:00' }, 'same-day');
    expect(h).toContain('tomorrow');
    expect(s).toContain('today');
  });

  it('recall message mentions 6 months and scaling', () => {
    const msg = recallMessage({ clinicName: 'Smile', patientName: 'Ravi' });
    expect(msg).toContain('Ravi');
    expect(msg).toContain('6 months');
    expect(msg).toContain('scaling');
  });
});

describe('convenience link builders', () => {
  const settings: ClinicSettings = {
    clinicName: 'SmileSlot Dental Clinic',
    doctors: [{ id: 'doc-1', name: 'Dr. Anjali' }],
    chairs: [{ id: 'chair-1', name: 'Chair 1' }],
    address: '12 MG Road',
    mapsLink: 'https://maps.example/x',
    workingOpen: '09:00',
    workingClose: '18:00',
    slotDuration: 30,
    recallPeriodMonths: 6,
    whatsappNumber: '',
  };
  const appt: Appointment = {
    id: 'a1',
    patientName: 'Ravi',
    mobile: '09820112345',
    doctorId: 'doc-1',
    chairId: 'chair-1',
    date: '2026-01-15',
    startTime: '10:00',
    durationMin: 30,
    treatment: 'Scaling',
    status: 'Booked',
    createdAt: '2025-07-15T10:00:00.000Z',
    recallDate: null,
    reminded: false,
  };

  it('bookingLinkFor normalizes the patient mobile', () => {
    const link = bookingLinkFor(settings, appt);
    expect(link).toContain(`${WHATSAPP_BASE}/919820112345?text=`);
    expect(decodeURIComponent(link.split('text=')[1])).toContain('Dr. Anjali');
  });

  it('reminderLinkFor and recallLinkFor produce wa.me links', () => {
    expect(reminderLinkFor(settings, appt, '24h')).toContain(`${WHATSAPP_BASE}/919820112345?text=`);
    expect(recallLinkFor(settings, appt)).toContain(`${WHATSAPP_BASE}/919820112345?text=`);
  });
});
