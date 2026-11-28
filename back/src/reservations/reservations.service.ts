import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DbService } from '../db/db.service';

export const BUSINESS_STATUSES = [
  'confirmed',
  'declined',
  'completed',
  'cancelled',
] as const;
export type BusinessStatus = (typeof BUSINESS_STATUSES)[number];

// Which status a reservation may move to from its current one
const ALLOWED_TRANSITIONS: Record<string, BusinessStatus[]> = {
  pending: ['confirmed', 'declined'],
  confirmed: ['completed', 'cancelled'],
};

const MAX_DAYS_AHEAD = 90;

const RESERVATION_COLUMNS = `
  r.id, r.venue_id, v.name AS venue_name, r.user_id, r.customer_name,
  r.customer_contact, r.party_size, r.reserved_for, r.notes, r.status,
  r.created_at, r.updated_at`;

export interface Reservation {
  id: string;
  venue_id: string;
  venue_name?: string;
  user_id: string;
  customer_name: string;
  customer_contact: string;
  party_size: number;
  reserved_for: Date;
  notes: string | null;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface BusinessVenue {
  id: string;
  name: string;
  category: string;
  claim_status: string;
}

export interface NewReservation {
  venueId: string;
  userId: string;
  customerName: string;
  customerContact: string;
  partySize: number;
  reservedFor: string;
  notes?: string;
}

@Injectable()
export class ReservationsService {
  constructor(private db: DbService) {}

  async create(input: NewReservation): Promise<Reservation> {
    const venueRes = await this.db.query<{ category: string }>(
      'SELECT category FROM venues WHERE id = $1',
      [input.venueId],
    );
    if (venueRes.rows.length === 0) {
      throw new NotFoundException('Venue not found');
    }
    if (venueRes.rows[0].category !== 'restaurant') {
      throw new BadRequestException('Only restaurants accept table bookings.');
    }

    const when = new Date(input.reservedFor);
    const now = Date.now();
    if (Number.isNaN(when.getTime()) || when.getTime() < now) {
      throw new BadRequestException('Pick a date and time in the future.');
    }
    if (when.getTime() > now + MAX_DAYS_AHEAD * 86400000) {
      throw new BadRequestException(
        `Bookings can be made at most ${MAX_DAYS_AHEAD} days ahead.`,
      );
    }

    // One open booking per person, venue and time slot
    const dup = await this.db.query(
      `SELECT 1 FROM reservations
       WHERE venue_id = $1 AND user_id = $2 AND reserved_for = $3
         AND status IN ('pending', 'confirmed')`,
      [input.venueId, input.userId, when.toISOString()],
    );
    if (dup.rows.length > 0) {
      throw new ConflictException(
        'You already have a booking at this restaurant for that time.',
      );
    }

    const res = await this.db.query<Reservation>(
      `INSERT INTO reservations
         (venue_id, user_id, customer_name, customer_contact, party_size, reserved_for, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.venueId,
        input.userId,
        input.customerName.trim(),
        input.customerContact.trim(),
        input.partySize,
        when.toISOString(),
        input.notes?.trim() || null,
      ],
    );
    return res.rows[0];
  }

  /** The owner's venues (from claims) and the reservations of the approved ones. */
  async findForBusiness(
    userId: string,
  ): Promise<{ venues: BusinessVenue[]; reservations: Reservation[] }> {
    const venuesRes = await this.db.query<BusinessVenue>(
      `SELECT v.id, v.name, v.category, c.status AS claim_status
       FROM venue_claims c
       JOIN venues v ON v.id = c.venue_id
       WHERE c.user_id = $1
       ORDER BY v.name ASC`,
      [userId],
    );

    const reservationsRes = await this.db.query<Reservation>(
      `SELECT ${RESERVATION_COLUMNS}
       FROM reservations r
       JOIN venues v ON v.id = r.venue_id
       JOIN venue_claims c ON c.venue_id = r.venue_id
         AND c.user_id = $1 AND c.status = 'approved'
       ORDER BY r.reserved_for ASC
       LIMIT 500`,
      [userId],
    );

    return { venues: venuesRes.rows, reservations: reservationsRes.rows };
  }

  async findForUser(userId: string): Promise<Reservation[]> {
    const id = (userId || '').trim();
    if (!id) return [];
    const res = await this.db.query<Reservation>(
      `SELECT ${RESERVATION_COLUMNS}
       FROM reservations r
       JOIN venues v ON v.id = r.venue_id
       WHERE r.user_id = $1
       ORDER BY r.reserved_for DESC
       LIMIT 100`,
      [id],
    );
    return res.rows;
  }

  async updateStatus(
    id: string,
    userId: string,
    status: BusinessStatus,
  ): Promise<Reservation> {
    const res = await this.db.query<{ status: string; venue_id: string }>(
      'SELECT status, venue_id FROM reservations WHERE id = $1',
      [id],
    );
    if (res.rows.length === 0) {
      throw new NotFoundException('Reservation not found');
    }
    const current = res.rows[0];

    const owner = await this.db.query(
      `SELECT 1 FROM venue_claims
       WHERE user_id = $1 AND venue_id = $2 AND status = 'approved'`,
      [userId, current.venue_id],
    );
    if (owner.rows.length === 0) {
      throw new ForbiddenException(
        'Only the verified owner of this venue can manage its reservations.',
      );
    }

    if (!(ALLOWED_TRANSITIONS[current.status] || []).includes(status)) {
      throw new BadRequestException(
        `A ${current.status} reservation can't be marked as ${status}.`,
      );
    }

    const updated = await this.db.query<Reservation>(
      `UPDATE reservations SET status = $1, updated_at = now()
       WHERE id = $2 RETURNING *`,
      [status, id],
    );
    return updated.rows[0];
  }
}
