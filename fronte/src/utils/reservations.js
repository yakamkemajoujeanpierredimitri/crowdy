// Table bookings: API calls when the backend is reachable, plus a localStorage
// store for the offline sandbox (so a booking made on the map shows up in the
// business dashboard of the same browser).

import { BACKEND_URL } from './config';
import { errorMessage } from './helpers';

const SANDBOX_KEY = 'crowdani_sandbox_reservations';

export const MAX_PARTY_SIZE = 20;
export const MAX_DAYS_AHEAD = 90;

export const RESERVATION_STATUSES = ['pending', 'confirmed', 'declined', 'cancelled', 'completed'];

export const STATUS_STYLES = {
  pending: { label: 'Pending', className: 'text-amber-300 bg-amber-400/10 border-amber-400/30' },
  confirmed: { label: 'Confirmed', className: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/30' },
  declined: { label: 'Declined', className: 'text-red-300 bg-red-400/10 border-red-400/30' },
  cancelled: { label: 'Cancelled', className: 'text-neutral-400 bg-neutral-800 border-neutral-700' },
  completed: { label: 'Completed', className: 'text-sky-300 bg-sky-400/10 border-sky-400/30' },
};

// Same rules as the backend (reservations.service.ts)
export const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'declined'],
  confirmed: ['completed', 'cancelled'],
};

/** "12:00 PM" / "07:30" → minutes after midnight, or null. */
function parseClock(text) {
  const m = String(text || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const ampm = m[3] ? m[3].toUpperCase() : null;
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

const pad = (n) => String(n).padStart(2, '0');

/**
 * Bookable times (HH:MM, every 30 min) for opening hours such as
 * "12:00 PM - 11:00 PM". The last slot is one hour before closing.
 * Falls back to 12:00–22:00 when the hours can't be read.
 */
export function getTimeSlots(hours) {
  const [openText, closeText] = String(hours || '').split('-');
  let open = parseClock(openText);
  let close = parseClock(closeText);
  if (open === null || close === null) {
    open = 12 * 60;
    close = 23 * 60;
  }
  if (close <= open) close = 24 * 60; // closes after midnight: stop at midnight
  const slots = [];
  for (let t = Math.ceil(open / 30) * 30; t <= close - 60; t += 30) {
    slots.push(`${pad(Math.floor(t / 60))}:${pad(t % 60)}`);
  }
  return slots;
}

/** YYYY-MM-DD for a Date, in local time. */
export function toDateInputValue(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local date + time inputs → Date. */
export function combineDateTime(dateStr, timeStr) {
  const [y, mo, d] = String(dateStr).split('-').map(Number);
  const [h, mi] = String(timeStr).split(':').map(Number);
  return new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0, 0, 0);
}

export function formatReservationDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatReservationTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

// ---------- Sandbox store ----------

function readSandbox() {
  try {
    const raw = localStorage.getItem(SANDBOX_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeSandbox(list) {
  try {
    localStorage.setItem(SANDBOX_KEY, JSON.stringify(list));
  } catch {
    // storage blocked: the booking lives for this page only
  }
}

export function getSandboxReservations() {
  return readSandbox().sort((a, b) => new Date(a.reserved_for) - new Date(b.reserved_for));
}

export function updateSandboxReservationStatus(id, status) {
  const list = readSandbox();
  const item = list.find((r) => r.id === id);
  if (!item) return { ok: false, error: 'Reservation not found.' };
  if (!(ALLOWED_TRANSITIONS[item.status] || []).includes(status)) {
    return { ok: false, error: `A ${item.status} reservation can't be marked as ${status}.` };
  }
  item.status = status;
  item.updated_at = new Date().toISOString();
  writeSandbox(list);
  return { ok: true, reservation: item };
}

// ---------- Create (live or sandbox) ----------

/**
 * Books a table. `payload`: { venueId, venueName, userId, customerName,
 * customerContact, partySize, reservedFor (ISO), notes }.
 * Returns { ok, reservation?, error? }.
 */
export async function createReservation(payload, isLiveBackend) {
  if (!isLiveBackend) {
    const list = readSandbox();
    const duplicate = list.some(
      (r) =>
        r.venue_id === payload.venueId &&
        r.user_id === payload.userId &&
        r.reserved_for === payload.reservedFor &&
        (r.status === 'pending' || r.status === 'confirmed'),
    );
    if (duplicate) return { ok: false, error: 'You already have a booking at this restaurant for that time.' };
    const now = new Date().toISOString();
    const reservation = {
      id: `sandbox-${Date.now()}`,
      venue_id: payload.venueId,
      venue_name: payload.venueName,
      user_id: payload.userId,
      customer_name: payload.customerName,
      customer_contact: payload.customerContact,
      party_size: payload.partySize,
      reserved_for: payload.reservedFor,
      notes: payload.notes || null,
      status: 'pending',
      created_at: now,
      updated_at: now,
    };
    writeSandbox([...list, reservation]);
    return { ok: true, reservation };
  }

  try {
    const res = await fetch(`${BACKEND_URL}/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venueId: payload.venueId,
        userId: payload.userId,
        customerName: payload.customerName,
        customerContact: payload.customerContact,
        partySize: payload.partySize,
        reservedFor: payload.reservedFor,
        ...(payload.notes ? { notes: payload.notes } : {}),
      }),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      // empty body
    }
    if (!res.ok) return { ok: false, error: errorMessage(data, 'Booking failed.') };
    return { ok: true, reservation: data };
  } catch {
    return { ok: false, error: 'Could not reach the server. Try again.' };
  }
}
