// Zero-cost WhatsApp click-to-chat utilities.
//
// IMPORTANT: We deliberately use ONLY the official free wa.me deep-link format:
//   https://wa.me/<number>?text=<encoded_message>
// No paid WhatsApp Cloud API / Business API is used anywhere.
//
// Phone numbers are normalized to the international Indian format 91XXXXXXXXXX
// (country code + 10-digit mobile) so wa.me always resolves correctly.

import type { Appointment, ClinicSettings } from './types';
import { recallDateFor } from './recalls';

export const WHATSAPP_BASE = 'https://wa.me';

/** Keep only ASCII digits from a loosely-formatted phone string. */
function keepDigits(input: string): string {
  return (input ?? '').replace(/\D/g, '');
}

/**
 * Normalize an Indian phone number to the wa.me format `91XXXXXXXXXX`.
 *
 * Handles: leading "+", country code "91", leading "0", and the separators
 * spaces, brackets and dashes — exactly as a receptionist might type them.
 *
 * Examples:
 *   "+91 98201-12345"  -> "919820112345"
 *   "09820112345"      -> "919820112345"
 *   "9820112345"       -> "919820112345"
 *   "919820112345"     -> "919820112345"
 */
export function normalizeIndianPhone(input: string): string {
  let digits = keepDigits(input);
  if (digits.length === 0) return '';

  // Also accept the international dialling prefix 0091.
  if (digits.startsWith('0091')) digits = digits.slice(2);

  // If 91 is present, remove it and any national trunk zero before checking
  // the ten-digit subscriber number. This handles 91+0+mobile as well.
  if (digits.startsWith('91') && digits.length > 10) {
    let national = digits.slice(2);
    if (national.startsWith('0')) national = national.slice(1);
    if (national.length === 10) return `91${national}`;
  }

  // National format with a leading trunk zero (for example 09820112345).
  if (digits.startsWith('0')) digits = digits.slice(1);

  // Bare 10-digit mobile.
  if (digits.length === 10) return `91${digits}`;

  // Already fully international (12 digits starting with 91).
  if (digits.length === 12 && digits.startsWith('91')) return digits;

  // Best-effort fallback for invalid input; validation is handled separately.
  return digits;
}

/** True only for a valid 10-digit Indian mobile subscriber number. */
export function isValidIndianMobile(input: string): boolean {
  return /^91[6-9]\d{9}$/.test(normalizeIndianPhone(input));
}

/**
 * Build a wa.me click-to-chat link.
 *
 * The message is encoded with `encodeURIComponent`, which yields clean
 * `%20` for spaces, `%0A` for newlines, `%26` for "&" and `%3F` for "?",
 * exactly as WhatsApp expects.
 */
export function buildWhatsAppLink(phone: string, message: string): string {
  const normalized = normalizeIndianPhone(phone);
  const encoded = encodeURIComponent(message);
  return `${WHATSAPP_BASE}/${normalized}?text=${encoded}`;
}

export interface WhatsAppBookingContext {
  clinicName: string;
  doctorName: string;
  date: string; // "YYYY-MM-DD"
  time: string; // "HH:mm"
  mapsLink?: string;
  address?: string;
}

/** 1) Booking confirmation message. */
export function bookingConfirmationMessage(ctx: WhatsAppBookingContext): string {
  const lines = [
    `Hello! Your appointment at *${ctx.clinicName}* is confirmed. ✅`,
    ``,
    `👨‍⚕️ Doctor: ${ctx.doctorName}`,
    `📅 Date: ${ctx.date}`,
    `⏰ Time: ${ctx.time}`,
  ];
  if (ctx.address) lines.push(`📍 Address: ${ctx.address}`);
  if (ctx.mapsLink) lines.push(`🗺️ Map: ${ctx.mapsLink}`);
  lines.push(``, `Please arrive 5 minutes early. Reply to confirm. Thank you! 🙏`);
  return lines.join('\n');
}

/** 2) Visit reminder message (24-hour or same-day). */
export function reminderMessage(
  ctx: WhatsAppBookingContext,
  when: '24h' | 'same-day' = '24h',
): string {
  const lead =
    when === 'same-day'
      ? `This is a gentle reminder that you have a dental appointment *today*.`
      : `This is a reminder about your dental appointment *tomorrow*.`;
  const lines = [
    `Hello from *${ctx.clinicName}*! 👋`,
    ``,
    lead,
    `👨‍⚕️ Doctor: ${ctx.doctorName}`,
    `📅 Date: ${ctx.date}`,
    `⏰ Time: ${ctx.time}`,
  ];
  if (ctx.address) lines.push(`📍 Address: ${ctx.address}`);
  if (ctx.mapsLink) lines.push(`🗺️ Map: ${ctx.mapsLink}`);
  lines.push(``, `See you soon! 🙏`);
  return lines.join('\n');
}

/** 3) 6-month scaling / check-up recall message. */
export function recallMessage(ctx: {
  clinicName: string;
  patientName?: string;
  mapsLink?: string;
  address?: string;
}): string {
  const lines = [
    `Hello${ctx.patientName ? ' ' + ctx.patientName : ''}! 👋`,
    ``,
    `It has been about 6 months since your last visit to *${ctx.clinicName}*.`,
    `Time for your routine scaling & dental check-up to keep that smile healthy! 😁`,
    ``,
    `📞 Reply to this message to book your slot.`,
  ];
  if (ctx.address) lines.push(`📍 Address: ${ctx.address}`);
  if (ctx.mapsLink) lines.push(`🗺️ Map: ${ctx.mapsLink}`);
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Convenience builders that tie an Appointment + ClinicSettings together and
// return a ready-to-open wa.me URL.
// ---------------------------------------------------------------------------

export function bookingLinkFor(settings: ClinicSettings, appt: Appointment): string {
  const doctor = settings.doctors.find((d) => d.id === appt.doctorId);
  return buildWhatsAppLink(
    appt.mobile,
    bookingConfirmationMessage({
      clinicName: settings.clinicName,
      doctorName: doctor?.name ?? 'the doctor',
      date: appt.date,
      time: appt.startTime,
      mapsLink: settings.mapsLink,
      address: settings.address,
    }),
  );
}

export function reminderLinkFor(
  settings: ClinicSettings,
  appt: Appointment,
  when: '24h' | 'same-day' = '24h',
): string {
  const doctor = settings.doctors.find((d) => d.id === appt.doctorId);
  return buildWhatsAppLink(
    appt.mobile,
    reminderMessage(
      {
        clinicName: settings.clinicName,
        doctorName: doctor?.name ?? 'the doctor',
        date: appt.date,
        time: appt.startTime,
        mapsLink: settings.mapsLink,
        address: settings.address,
      },
      when,
    ),
  );
}

export function recallLinkFor(settings: ClinicSettings, appt: Appointment): string {
  const due = recallDateFor(appt, settings);
  return buildWhatsAppLink(
    appt.mobile,
    recallMessage({
      clinicName: settings.clinicName,
      patientName: appt.patientName,
      mapsLink: settings.mapsLink,
      address: settings.address,
    }) + `\n📅 Suggested visit: ${due}`,
  );
}
