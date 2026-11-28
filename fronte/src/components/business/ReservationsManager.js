'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  CalendarDays,
  Check,
  Clock,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Users,
  X,
  Ban,
  CheckCheck,
  Inbox,
} from 'lucide-react';
import {
  ALLOWED_TRANSITIONS,
  STATUS_STYLES,
  formatReservationDate,
  formatReservationTime,
} from '../../utils/reservations';

const FILTERS = [
  { id: 'pending', label: 'To review' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'all', label: 'All' },
];

const ACTIONS = {
  confirmed: { label: 'Confirm', icon: Check, className: 'bg-emerald-500 hover:bg-emerald-400 text-black', ask: false },
  declined: { label: 'Decline', icon: X, className: 'bg-neutral-900 border border-red-500/40 text-red-300 hover:bg-red-500/10', ask: true },
  completed: { label: 'Seated', icon: CheckCheck, className: 'bg-neutral-900 border border-sky-400/40 text-sky-300 hover:bg-sky-400/10', ask: false },
  cancelled: { label: 'Cancel', icon: Ban, className: 'bg-neutral-900 border border-neutral-700 text-neutral-300 hover:bg-neutral-800', ask: true },
};

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function ContactLink({ value }) {
  const v = String(value || '');
  const isEmail = v.includes('@');
  const href = isEmail ? `mailto:${v}` : `tel:${v.replace(/[^\d+]/g, '')}`;
  const Icon = isEmail ? Mail : Phone;
  return (
    <a href={href} className="inline-flex items-center gap-1.5 text-yellow-400 hover:text-yellow-300 break-all">
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {v}
    </a>
  );
}

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="bg-neutral-900 p-4 rounded-2xl border border-neutral-800">
      <div className="flex items-center gap-2 text-neutral-400 mb-1">
        <Icon className="w-4 h-4 text-yellow-400" />
        <span className="text-[10px] font-mono uppercase tracking-wider">{label}</span>
      </div>
      <div className="text-2xl font-bold text-white font-mono">{value}</div>
      {hint && <p className="text-[11px] text-neutral-500 mt-0.5">{hint}</p>}
    </div>
  );
}

function ReservationCard({ reservation, onAction, busy, askingFor, setAskingFor }) {
  const r = reservation;
  const style = STATUS_STYLES[r.status] || STATUS_STYLES.pending;
  const actions = ALLOWED_TRANSITIONS[r.status] || [];

  const run = (status) => {
    const a = ACTIONS[status];
    if (a.ask && askingFor !== `${r.id}:${status}`) {
      setAskingFor(`${r.id}:${status}`);
      return;
    }
    setAskingFor(null);
    onAction(r.id, status);
  };

  return (
    <li className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-4">
      {/* When */}
      <div className="flex md:flex-col items-center md:items-start gap-3 md:gap-0 md:w-28 shrink-0">
        <span className="text-lg font-bold font-mono text-white">{formatReservationTime(r.reserved_for)}</span>
        <span className="text-xs text-neutral-400">{formatReservationDate(r.reserved_for)}</span>
        <span
          className={`md:hidden ml-auto text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border ${style.className}`}
        >
          {style.label}
        </span>
      </div>

      {/* Who */}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm font-bold text-white">{r.customer_name}</span>
          <span className="inline-flex items-center gap-1 text-xs text-neutral-300 font-mono">
            <Users className="w-3.5 h-3.5 text-neutral-500" />
            {r.party_size} {r.party_size === 1 ? 'guest' : 'guests'}
          </span>
          {r.venue_name && <span className="text-xs text-neutral-500 truncate">· {r.venue_name}</span>}
        </div>
        <div className="text-xs">
          <ContactLink value={r.customer_contact} />
        </div>
        {r.notes && (
          <p className="text-xs text-neutral-400 flex items-start gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 mt-0.5 shrink-0 text-neutral-500" />
            <span className="break-words">{r.notes}</span>
          </p>
        )}
      </div>

      {/* Status + actions */}
      <div className="flex flex-wrap md:flex-nowrap items-center gap-2 md:justify-end">
        <span
          className={`hidden md:inline-block text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border ${style.className}`}
        >
          {style.label}
        </span>
        {actions.map((status) => {
          const a = ACTIONS[status];
          const Icon = a.icon;
          const asking = askingFor === `${r.id}:${status}`;
          return (
            <button
              key={status}
              type="button"
              disabled={busy}
              onClick={() => run(status)}
              className={`flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold font-mono transition cursor-pointer disabled:opacity-50 ${a.className}`}
            >
              <Icon className="w-3.5 h-3.5" />
              {asking ? `${a.label}?` : a.label}
            </button>
          );
        })}
      </div>
    </li>
  );
}

export default function ReservationsManager({ data, showMessage }) {
  const { mode, venues, reservations, error, lastUpdated, reload, updateStatus } = data;
  const [filter, setFilter] = useState('pending');
  const [venueFilter, setVenueFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [askingFor, setAskingFor] = useState(null);

  // "Now" for upcoming/past splits, refreshed every minute
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const approvedVenues = venues.filter((v) => v.claim_status === 'approved');
  const pendingClaims = venues.filter((v) => v.claim_status === 'pending');
  const venueOptions = useMemo(() => {
    const map = new Map();
    reservations.forEach((r) => map.set(r.venue_id, r.venue_name || 'Venue'));
    return [...map.entries()];
  }, [reservations]);

  const visible = useMemo(() => {
    const t = nowMs;
    let list = reservations.filter((r) => venueFilter === 'all' || r.venue_id === venueFilter);
    if (filter === 'pending') list = list.filter((r) => r.status === 'pending');
    if (filter === 'upcoming')
      list = list.filter((r) => new Date(r.reserved_for).getTime() >= t && ['pending', 'confirmed'].includes(r.status));
    if (filter === 'past') list = list.filter((r) => new Date(r.reserved_for).getTime() < t);
    const sorted = [...list].sort((a, b) => new Date(a.reserved_for) - new Date(b.reserved_for));
    return filter === 'past' ? sorted.reverse() : sorted;
  }, [reservations, filter, venueFilter, nowMs]);

  const counts = useMemo(() => {
    const t = nowMs;
    return {
      pending: reservations.filter((r) => r.status === 'pending').length,
      upcoming: reservations.filter(
        (r) => new Date(r.reserved_for).getTime() >= t && ['pending', 'confirmed'].includes(r.status),
      ).length,
    };
  }, [reservations, nowMs]);

  const today = new Date(nowMs);
  const todayGuests = reservations
    .filter((r) => r.status === 'confirmed' && isSameDay(new Date(r.reserved_for), today))
    .reduce((sum, r) => sum + (Number(r.party_size) || 0), 0);

  const handleAction = async (id, status) => {
    setBusyId(id);
    const result = await updateStatus(id, status);
    setBusyId(null);
    if (showMessage) {
      showMessage(
        result.ok ? `Reservation ${STATUS_STYLES[status].label.toLowerCase()}.` : result.error,
        result.ok ? 'success' : 'error',
      );
    }
  };

  if (mode === 'loading') {
    return <div className="text-sm text-neutral-400 font-mono py-10 text-center">Loading reservations…</div>;
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white">Reservations</h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            Table requests from Crowdani users. Confirm or decline them, and mark guests as seated.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-[10px] text-neutral-500 font-mono">
              Updated {lastUpdated.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-neutral-300 hover:text-white hover:border-yellow-400/40 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {mode === 'sandbox' && (
        <div className="text-xs text-neutral-400 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3">
          <span className="text-yellow-400 font-bold">Sandbox mode</span> — backend not reachable. Showing the bookings
          made in this browser from the map.
        </div>
      )}
      {error && (
        <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">{error}</div>
      )}

      {/* Live: owner has no verified venue yet */}
      {mode === 'live' && approvedVenues.length === 0 && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 text-center">
          <Inbox className="w-8 h-8 text-neutral-500 mx-auto mb-3" />
          {pendingClaims.length > 0 ? (
            <>
              <p className="text-sm font-bold text-white">Your claim is awaiting approval</p>
              <p className="text-xs text-neutral-400 mt-1">
                Reservations for {pendingClaims.map((v) => v.name).join(', ')} will appear here once the claim is
                verified.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-white">No verified venue yet</p>
              <p className="text-xs text-neutral-400 mt-1">Claim your restaurant to start receiving table bookings.</p>
              <Link
                href="/business/claim"
                className="inline-block mt-4 bg-yellow-400 hover:bg-yellow-300 text-black text-xs font-bold font-mono px-4 py-2 rounded-lg transition"
              >
                Claim a venue
              </Link>
            </>
          )}
        </div>
      )}

      {mode === 'live' && approvedVenues.length > 0 && !approvedVenues.some((v) => v.category === 'restaurant') && (
        <div className="text-xs text-neutral-400 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3">
          Table booking is available for restaurants only. None of your verified venues is a restaurant.
        </div>
      )}

      {(mode === 'sandbox' || approvedVenues.length > 0) && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard icon={Clock} label="To review" value={counts.pending} hint="Waiting for your answer" />
            <StatCard icon={CalendarDays} label="Upcoming" value={counts.upcoming} hint="Pending + confirmed" />
            <StatCard icon={Users} label="Guests today" value={todayGuests} hint="Confirmed covers" />
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="flex gap-1 overflow-x-auto scrollbar-none -mx-1 px-1" role="tablist">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer ${
                    filter === f.id
                      ? 'bg-yellow-400/10 text-yellow-400 border-yellow-400/40'
                      : 'text-neutral-400 border-neutral-800 hover:text-white hover:bg-neutral-900'
                  }`}
                >
                  {f.label}
                  {f.id === 'pending' && counts.pending > 0 && (
                    <span className="ml-1.5 bg-yellow-400 text-black rounded px-1.5 text-[10px]">{counts.pending}</span>
                  )}
                </button>
              ))}
            </div>
            {venueOptions.length > 1 && (
              <select
                value={venueFilter}
                onChange={(e) => setVenueFilter(e.target.value)}
                aria-label="Filter by venue"
                className="w-full sm:w-auto px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-lg text-xs text-white"
              >
                <option value="all">All venues</option>
                {venueOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* List */}
          {visible.length === 0 ? (
            <div className="bg-neutral-900 border border-dashed border-neutral-800 rounded-2xl p-8 text-center">
              <CalendarCheck className="w-7 h-7 text-neutral-600 mx-auto mb-2" />
              <p className="text-sm text-neutral-400">
                {filter === 'pending' ? 'No requests waiting for review.' : 'No reservations here.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((r) => (
                <ReservationCard
                  key={r.id}
                  reservation={r}
                  onAction={handleAction}
                  busy={busyId === r.id}
                  askingFor={askingFor}
                  setAskingFor={setAskingFor}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
