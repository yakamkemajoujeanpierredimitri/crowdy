'use client';

import { useCallback, useEffect, useState } from 'react';
import { BACKEND_URL } from '../../utils/config';
import { errorMessage } from '../../utils/helpers';
import { getSandboxReservations, updateSandboxReservationStatus } from '../../utils/reservations';

const POLL_MS = 30000;

/**
 * Reservations received by the signed-in business owner.
 * Live: GET /reservations/business (venues with an approved claim).
 * Backend unreachable: the sandbox bookings saved in this browser.
 */
export default function useBusinessReservations(userId) {
  const [state, setState] = useState({
    mode: 'loading', // 'loading' | 'live' | 'sandbox'
    venues: [],
    reservations: [],
    error: '',
    lastUpdated: null,
  });

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch(`${BACKEND_URL}/reservations/business?userId=${encodeURIComponent(userId)}`);
      let body = null;
      try {
        body = await res.json();
      } catch {
        // empty body
      }
      if (!res.ok) {
        setState((s) => ({ ...s, mode: 'live', error: errorMessage(body, 'Could not load reservations.') }));
        return;
      }
      setState({
        mode: 'live',
        venues: Array.isArray(body?.venues) ? body.venues : [],
        reservations: Array.isArray(body?.reservations) ? body.reservations : [],
        error: '',
        lastUpdated: new Date(),
      });
    } catch {
      // Backend not reachable: offline sandbox
      setState({
        mode: 'sandbox',
        venues: [],
        reservations: getSandboxReservations(),
        error: '',
        lastUpdated: new Date(),
      });
    }
  }, [userId]);

  useEffect(() => {
    // Initial load, then keep the list fresh while the dashboard is open
    const first = setTimeout(load, 0);
    const timer = setInterval(load, POLL_MS);
    // Sandbox bookings made in another tab
    const onStorage = () => load();
    window.addEventListener('storage', onStorage);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener('storage', onStorage);
    };
  }, [load]);

  /** Returns { ok, error? }. */
  const updateStatus = useCallback(
    async (reservationId, status) => {
      if (state.mode === 'sandbox') {
        const result = updateSandboxReservationStatus(reservationId, status);
        if (result.ok) {
          setState((s) => ({ ...s, reservations: getSandboxReservations(), lastUpdated: new Date() }));
        }
        return result;
      }
      try {
        const res = await fetch(`${BACKEND_URL}/reservations/${reservationId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, status }),
        });
        let body = null;
        try {
          body = await res.json();
        } catch {
          // empty body
        }
        if (!res.ok) return { ok: false, error: errorMessage(body, 'Update failed.') };
        setState((s) => ({
          ...s,
          reservations: s.reservations.map((r) =>
            r.id === reservationId ? { ...r, status: body.status, updated_at: body.updated_at } : r,
          ),
          lastUpdated: new Date(),
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not reach the server.' };
      }
    },
    [state.mode, userId],
  );

  const pendingCount = state.reservations.filter((r) => r.status === 'pending').length;

  return { ...state, pendingCount, reload: load, updateStatus };
}
