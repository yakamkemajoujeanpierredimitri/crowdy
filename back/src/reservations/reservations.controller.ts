import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { BUSINESS_STATUSES, ReservationsService } from './reservations.service';
import type { BusinessStatus } from './reservations.service';

export class CreateReservationDto {
  @IsUUID()
  venueId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  userId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  customerName!: string;

  // Phone number or email address
  @IsString()
  @MinLength(5)
  @MaxLength(120)
  customerContact!: string;

  @IsInt()
  @Min(1)
  @Max(20)
  partySize!: number;

  // Date and time of the booking, e.g. 2026-12-05T20:00:00+01:00
  @IsISO8601({ strict: true })
  reservedFor!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class UpdateReservationStatusDto {
  // The business owner making the change (must have an approved claim on the venue)
  @IsUUID()
  userId!: string;

  @IsIn(BUSINESS_STATUSES)
  status!: BusinessStatus;
}

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  // A customer books a table at a restaurant
  @Post()
  async create(@Body() body: CreateReservationDto) {
    return this.reservationsService.create(body);
  }

  // Reservations received by the venues a business owner has an approved claim on
  @Get('business')
  async forBusiness(@Query('userId', new ParseUUIDPipe()) userId: string) {
    return this.reservationsService.findForBusiness(userId);
  }

  // A customer's own bookings
  @Get('user')
  async forUser(@Query('userId') userId: string) {
    return this.reservationsService.findForUser(userId);
  }

  // Business owner confirms / declines / completes / cancels a reservation
  @Patch(':id/status')
  async updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateReservationStatusDto,
  ) {
    return this.reservationsService.updateStatus(id, body.userId, body.status);
  }
}
