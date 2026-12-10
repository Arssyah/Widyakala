import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import type { ItemCondition } from '../entities/inventory-item.entity.js';
import type { ProcurementStatus } from '../entities/procurement-request.entity.js';
import type { RoomRentalStatus } from '../entities/room-rental.entity.js';

export class CreateRoomDto {
  @IsString()
  @IsNotEmpty({ message: 'Kode ruangan wajib diisi' })
  @MaxLength(32)
  code!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama ruangan wajib diisi' })
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  capacity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  location?: string;

  @IsOptional()
  @IsBoolean()
  isRentable?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class CreateInventoryItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Kode barang wajib diisi' })
  @MaxLength(32)
  code!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama barang wajib diisi' })
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsUUID('4')
  roomId?: string | null;

  @IsInt()
  @Min(0)
  quantity!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  minStock?: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  unit?: string;

  @IsOptional()
  @IsIn(['baik', 'rusak_ringan', 'rusak_berat'])
  condition?: ItemCondition;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class AdjustItemStockDto {
  @IsInt()
  @Min(0)
  quantity!: number;

  @IsOptional()
  @IsIn(['baik', 'rusak_ringan', 'rusak_berat'])
  condition?: ItemCondition;
}

export class CreateProcurementDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama barang yang dibutuhkan wajib diisi' })
  @MaxLength(150)
  itemName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  unit?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class UpdateProcurementStatusDto {
  @IsIn(['pending', 'approved', 'rejected', 'fulfilled'])
  status!: ProcurementStatus;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  decisionNote?: string;
}

export class CreateRoomRentalDto {
  @IsUUID('4')
  roomId!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama acara wajib diisi' })
  @MaxLength(150)
  eventName!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama penyewa wajib diisi' })
  @MaxLength(150)
  renterName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  renterContact?: string;

  @IsDateString({}, { message: 'Waktu mulai tidak valid' })
  startsAt!: string;

  @IsDateString({}, { message: 'Waktu selesai tidak valid' })
  endsAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class UpdateRentalStatusDto {
  @IsIn(['pending', 'approved', 'rejected', 'cancelled'])
  status!: RoomRentalStatus;
}
