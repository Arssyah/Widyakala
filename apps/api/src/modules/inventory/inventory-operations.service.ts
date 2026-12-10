import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import type {
  CreateProcurementDto,
  CreateRoomRentalDto,
  UpdateProcurementStatusDto,
  UpdateRentalStatusDto,
} from './dto/inventory.dto.js';
import { InventoryRoom } from './entities/inventory-room.entity.js';
import {
  ProcurementRequest,
  type ProcurementStatus,
} from './entities/procurement-request.entity.js';
import {
  RoomRental,
  type RoomRentalStatus,
} from './entities/room-rental.entity.js';

export interface ProcurementView {
  id: string;
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  reason: string | null;
  status: ProcurementStatus;
  requesterName: string | null;
  decisionNote: string | null;
  createdAt: string;
}

export interface RoomRentalView {
  id: string;
  roomId: string;
  roomCode: string;
  roomName: string;
  eventName: string;
  renterName: string;
  renterContact: string | null;
  startsAt: string;
  endsAt: string;
  status: RoomRentalStatus;
  notes: string | null;
  createdAt: string;
}

@Injectable()
export class InventoryOperationsService {
  constructor(
    @InjectRepository(ProcurementRequest)
    private readonly procRepo: Repository<ProcurementRequest>,
    @InjectRepository(RoomRental)
    private readonly rentalRepo: Repository<RoomRental>,
    @InjectRepository(InventoryRoom)
    private readonly roomRepo: Repository<InventoryRoom>,
    private readonly auditService: AuditService,
  ) {}

  async listProcurements(): Promise<ProcurementView[]> {
    const rows = await this.procRepo.find({
      relations: { requester: true },
      order: { createdAt: 'DESC' },
    });
    return rows.map((r) => ({
      id: r.id,
      itemName: r.itemName,
      category: r.category,
      quantity: r.quantity,
      unit: r.unit,
      reason: r.reason,
      status: r.status,
      requesterName: r.requester?.fullName ?? null,
      decisionNote: r.decisionNote,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async createProcurement(
    dto: CreateProcurementDto,
    actorUserId: string,
  ): Promise<ProcurementView> {
    const itemName = dto.itemName.trim();
    if (!itemName) {
      throw new BadRequestException('Nama barang wajib diisi');
    }

    const saved = await this.procRepo.save(
      this.procRepo.create({
        itemName,
        category: dto.category?.trim() || 'Umum',
        quantity: dto.quantity,
        unit: dto.unit?.trim() || 'unit',
        reason: dto.reason?.trim() || null,
        status: 'pending',
        requestedBy: actorUserId,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'inventory.procurement_requested',
      entity: 'inventory.procurement_requests',
      entityId: saved.id,
      meta: { itemName, quantity: saved.quantity },
    });

    return {
      id: saved.id,
      itemName: saved.itemName,
      category: saved.category,
      quantity: saved.quantity,
      unit: saved.unit,
      reason: saved.reason,
      status: saved.status,
      requesterName: null,
      decisionNote: saved.decisionNote,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async updateProcurementStatus(
    id: string,
    dto: UpdateProcurementStatusDto,
    actorUserId: string,
  ): Promise<{ ok: true }> {
    const row = await this.procRepo.findOneBy({ id });
    if (!row) {
      throw new NotFoundException('Pengajuan kebutuhan barang tidak ditemukan');
    }
    row.status = dto.status;
    row.decidedBy = actorUserId;
    if (dto.decisionNote !== undefined) {
      row.decisionNote = dto.decisionNote.trim() || null;
    }
    await this.procRepo.save(row);

    await this.auditService.record({
      actorUserId,
      action: 'inventory.procurement_status_updated',
      entity: 'inventory.procurement_requests',
      entityId: id,
      meta: { status: dto.status },
    });

    return { ok: true };
  }

  async listRentals(): Promise<RoomRentalView[]> {
    const rows = await this.rentalRepo.find({
      relations: { room: true },
      order: { startsAt: 'DESC' },
    });
    return rows.map((r) => ({
      id: r.id,
      roomId: r.roomId,
      roomCode: r.room.code,
      roomName: r.room.name,
      eventName: r.eventName,
      renterName: r.renterName,
      renterContact: r.renterContact,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      status: r.status,
      notes: r.notes,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  private async ensureNoApprovedOverlap(
    roomId: string,
    startsAt: Date,
    endsAt: Date,
    excludeRentalId?: string,
  ): Promise<void> {
    const qb = this.rentalRepo
      .createQueryBuilder('r')
      .where('r.room_id = :roomId', { roomId })
      .andWhere('r.status = :status', { status: 'approved' })
      .andWhere('r.starts_at < :endsAt', { endsAt })
      .andWhere('r.ends_at > :startsAt', { startsAt });

    if (excludeRentalId) {
      qb.andWhere('r.id != :excludeRentalId', { excludeRentalId });
    }

    const conflict = await qb.getOne();
    if (conflict) {
      throw new ConflictException(
        `Jadwal ruangan bentrok dengan acara "${conflict.eventName}" yang sudah disetujui`,
      );
    }
  }

  async createRental(
    dto: CreateRoomRentalDto,
    actorUserId: string,
  ): Promise<RoomRentalView> {
    const room = await this.roomRepo.findOneBy({ id: dto.roomId });
    if (!room) {
      throw new NotFoundException('Ruangan tidak ditemukan');
    }
    if (!room.isRentable) {
      throw new BadRequestException(
        `Ruangan "${room.name}" tidak dibuka untuk penyewaan event`,
      );
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt) {
      throw new BadRequestException('Waktu selesai harus lebih akhir dari waktu mulai');
    }

    await this.ensureNoApprovedOverlap(room.id, startsAt, endsAt);

    const saved = await this.rentalRepo.save(
      this.rentalRepo.create({
        roomId: room.id,
        eventName: dto.eventName.trim(),
        renterName: dto.renterName.trim(),
        renterContact: dto.renterContact?.trim() || null,
        startsAt,
        endsAt,
        status: 'pending',
        notes: dto.notes?.trim() || null,
        createdBy: actorUserId,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'inventory.rental_requested',
      entity: 'inventory.room_rentals',
      entityId: saved.id,
      meta: { roomId: room.id, eventName: saved.eventName },
    });

    return {
      id: saved.id,
      roomId: room.id,
      roomCode: room.code,
      roomName: room.name,
      eventName: saved.eventName,
      renterName: saved.renterName,
      renterContact: saved.renterContact,
      startsAt: saved.startsAt.toISOString(),
      endsAt: saved.endsAt.toISOString(),
      status: saved.status,
      notes: saved.notes,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async updateRentalStatus(
    id: string,
    dto: UpdateRentalStatusDto,
    actorUserId: string,
  ): Promise<{ ok: true }> {
    const rental = await this.rentalRepo.findOneBy({ id });
    if (!rental) {
      throw new NotFoundException('Data sewa ruangan tidak ditemukan');
    }

    if (dto.status === 'approved') {
      await this.ensureNoApprovedOverlap(
        rental.roomId,
        rental.startsAt,
        rental.endsAt,
        rental.id,
      );
    }

    rental.status = dto.status;
    rental.decidedBy = actorUserId;
    await this.rentalRepo.save(rental);

    await this.auditService.record({
      actorUserId,
      action: 'inventory.rental_status_updated',
      entity: 'inventory.room_rentals',
      entityId: id,
      meta: { status: dto.status },
    });

    return { ok: true };
  }
}
