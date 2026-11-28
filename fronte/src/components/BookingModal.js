'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, CalendarDays, Clock, Users, Minus, Plus, Check, Utensils } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  MAX_DAYS_AHEAD,
  MAX_PARTY_SIZE,
  combineDateTime,
  createReservation,
  getTimeSlots,
  toDateInputValue,
} from '../utils/reservations';

// Bookings must be at least this far in the future
const MIN_LEAD_MINUTES = 30;

const inputClass =
  'w-full px-3 py-2.5 bg-neutral-900 border border-neutral-800 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-yellow-400/60';
const labelClass = 'text-[10px] font-mono uppercase text-neutral-400 tracking-wider mb-1 flex items-center gap-1.5';

export default function BookingModal({ venue, isLiveBackend, onClose, showToast }) {
  const { user } = useAuth();
  const allSlots = useMemo(() => getTimeSlots(venue?.hours), [venue?.hours]);

  // Fixed when the form opens
  const [openedAt] = useState(() => Date.now());
  const today = new Date(openedAt);
  const minDate = toDateInputValue(today);
  const maxDate = toDateInputValue(new Date(today.getTime() + MAX_DAYS_AHEAD * 86400000));

  // Start on today, or tomorrow when today's last table has already gone
  const [date, setDate] = useState(() => {
    const earliest = openedAt + MIN_LEAD_MINUTES * 60000;
    const todayHasSlots = allSlots.some((t) => combineDateTime(minDate, t).getTime() >= earliest);
    return todayHasSlots ? minDate : toDateInputValue(new Date(openedAt + 86400000));
  });
  const [time, setTime] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [name, setName] = useState(user?.name && !/^(Anonymous|Test )/.test(user.name) ? user.name : '');
  const [contact, setContact] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  // Close with Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Hide slots that are already past (or too soon) for today
  const slots = useMemo(() => {
    const earliest = openedAt + MIN_LEAD_MINUTES * 60000;
    return allSlots.filter((t) => combineDateTime(date, t).getTime() >= earliest);
  }, [allSlots, date, openedAt]);
  const selectedTime = slots.includes(time) ? time : '';

  const contactValid = /^\S+@\S+\.\S+$/.test(contact.trim()) || /^\+?[\d\s().-]{6,}$/.test(contact.trim());
  const canSubmit = name.trim().length >= 2 && contactValid && selectedTime && partySize >= 1 && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) {
      setError(!selectedTime ? 'Pick a time.' : !contactValid ? 'Enter a valid phone number or email.' : 'Enter your name.');
      return;
    }
    setSubmitting(true);
    setError('');
    const when = combineDateTime(date, selectedTime);
    const result = await createReservation(
      {
        venueId: venue.id,
        venueName: venue.name,
        userId: user?.id || 'anonymous',
        customerName: name.trim(),
        customerContact: contact.trim(),
        partySize,
        reservedFor: when.toISOString(),
        notes: notes.trim(),
      },
      isLiveBackend,
    );
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDone(when);
    if (showToast) showToast('Booking request sent to the restaurant!');
  };

  if (!venue || typeof document === 'undefined') return null;

  // Rendered into <body> so it sits above the search bar and other map overlays
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-neutral-950 border border-neutral-800 rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 text-neutral-100"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 text-neutral-400 hover:text-white bg-neutral-900 p-1.5 rounded-full border border-neutral-800 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5 pr-8">
          <div className="w-10 h-10 rounded-xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center text-yellow-400 shrink-0">
            <Utensils className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 id="booking-title" className="text-base font-bold text-white font-mono truncate">
              Book a table
            </h2>
            <p className="text-xs text-neutral-400 truncate">{venue.name}</p>
          </div>
        </div>

        {done ? (
          <div className="text-center py-6">
            <div className="w-12 h-12 rounded-full bg-emerald-400/10 border border-emerald-400/30 flex items-center justify-center text-emerald-300 mx-auto mb-3">
              <Check className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-white">Request sent</p>
            <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
              Table for {partySize} on{' '}
              {done.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} at{' '}
              {done.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}.
              <br />
              The restaurant will confirm your booking.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full bg-yellow-400 hover:bg-yellow-300 text-black font-bold font-mono py-2.5 rounded-xl transition cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="booking-date" className={labelClass}>
                  <CalendarDays className="w-3 h-3" /> Date
                </label>
                <input
                  id="booking-date"
                  type="date"
                  required
                  min={minDate}
                  max={maxDate}
                  value={date}
                  onChange={(e) => setDate(e.target.value || minDate)}
                  className={`${inputClass} [color-scheme:dark]`}
                />
              </div>
              <div>
                <label htmlFor="booking-time" className={labelClass}>
                  <Clock className="w-3 h-3" /> Time
                </label>
                <select
                  id="booking-time"
                  required
                  value={selectedTime}
                  onChange={(e) => setTime(e.target.value)}
                  className={inputClass}
                  disabled={slots.length === 0}
                >
                  <option value="">{slots.length === 0 ? 'No times left' : 'Select…'}</option>
                  {slots.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {slots.length === 0 && (
              <p className="text-[11px] text-amber-300 -mt-2">No more tables today — pick another date.</p>
            )}

            <div>
              <span className={labelClass}>
                <Users className="w-3 h-3" /> Guests
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Fewer guests"
                  onClick={() => setPartySize((n) => Math.max(1, n - 1))}
                  disabled={partySize <= 1}
                  className="w-10 h-10 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center hover:border-yellow-400/50 disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-lg font-bold font-mono text-white" aria-live="polite">
                  {partySize}
                </span>
                <button
                  type="button"
                  aria-label="More guests"
                  onClick={() => setPartySize((n) => Math.min(MAX_PARTY_SIZE, n + 1))}
                  disabled={partySize >= MAX_PARTY_SIZE}
                  className="w-10 h-10 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center hover:border-yellow-400/50 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="booking-name" className={labelClass}>
                Name
              </label>
              <input
                id="booking-name"
                type="text"
                autoComplete="name"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mario Rossi"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="booking-contact" className={labelClass}>
                Phone or email
              </label>
              <input
                id="booking-contact"
                type="text"
                inputMode="email"
                autoComplete="email"
                maxLength={120}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="+39 040 123456 or mario@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="booking-notes" className={labelClass}>
                Notes <span className="normal-case text-neutral-500">(optional)</span>
              </label>
              <textarea
                id="booking-notes"
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Allergies, high chair, outdoor table…"
                className={`${inputClass} resize-none`}
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full bg-yellow-400 hover:bg-yellow-300 disabled:bg-neutral-800 disabled:text-neutral-500 text-black font-bold font-mono py-3 rounded-xl transition cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting ? 'Sending…' : `Request table for ${partySize}`}
            </button>
            {!isLiveBackend && (
              <p className="text-[10px] text-neutral-500 text-center font-mono">
                Sandbox mode: the booking is saved in this browser only.
              </p>
            )}
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
