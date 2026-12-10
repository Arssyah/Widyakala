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
  AdjustItemStockDto,
  CreateInventoryItemDto,
  CreateRoomDto,
} from './dto/inventory.dto.js';
import {
  InventoryItem,
  type ItemCondition,
} from './entities/inventory-item.entity.js';
import { InventoryRoom } from './entities/inventory-room.entity.js';

export interface InventoryItemView {
  id: string;
  code: string;
  name: string;
  category: string;
  roomId: string | null;
  roomName: string | null;
  quantity: number;
  minStock: number;
  isLowStock: boolean;
  unit: string;
  condition: ItemCondition;
  notes: string | null;
  updatedAt: string;
}

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(InventoryRoom)
    private readonly roomRepo: Repository<InventoryRoom>,
    @InjectRepository(InventoryItem)
    private readonly itemRepo: Repository<InventoryItem>,
    private readonly auditService: AuditService,
  ) {}

  async listRooms(): Promise<InventoryRoom[]> {
    return this.roomRepo.find({ order: { code: 'ASC' } });
  }

  async createRoom(
    dto: CreateRoomDto,
    actorUserId: string,
  ): Promise<InventoryRoom> {
    const code = dto.code.trim().toUpperCase();
    const name = dto.name.trim();
    if (!code || !name) {
      throw new BadRequestException('Kode dan nama ruangan wajib diisi');
    }

    const dup = await this.roomRepo.findOneBy({ code });
    if (dup) {
      throw new ConflictException(`Kode ruangan "${code}" sudah terdaftar`);
    }

    const saved = await this.roomRepo.save(
      this.roomRepo.create({
        code,
        name,
        capacity: dto.capacity ?? 0,
        location: dto.location?.trim() || null,
        isRentable: dto.isRentable ?? false,
        isActive: true,
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'inventory.room_created',
      entity: 'inventory.rooms',
      entityId: saved.id,
      meta: { code, name, isRentable: saved.isRentable },
    });

    return saved;
  }

  async deleteRoom(roomId: string, actorUserId: string): Promise<void> {
    const existing = await this.roomRepo.findOneBy({ id: roomId });
    if (!existing) {
      throw new NotFoundException('Ruangan tidak ditemukan');
    }
    await this.roomRepo.delete({ id: roomId });
    await this.auditService.record({
      actorUserId,
      action: 'inventory.room_deleted',
      entity: 'inventory.rooms',
      entityId: roomId,
      meta: { code: existing.code },
    });
  }

  async listItems(): Promise<InventoryItemView[]> {
    const rows = await this.itemRepo.find({
      relations: { room: true },
      order: { code: 'ASC' },
    });
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      category: r.category,
      roomId: r.roomId,
      roomName: r.room?.name ?? null,
      quantity: r.quantity,
      minStock: r.minStock,
      isLowStock: r.quantity <= r.minStock && r.minStock > 0,
      unit: r.unit,
      condition: r.condition,
      notes: r.notes,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  async createItem(
    dto: CreateInventoryItemDto,
    actorUserId: string,
  ): Promise<InventoryItemView> {
    const code = dto.code.trim().toUpperCase();
    const name = dto.name.trim();
    if (!code || !name) {
      throw new BadRequestException('Kode dan nama barang wajib diisi');
    }

    const dup = await this.itemRepo.findOneBy({ code });
    if (dup) {
      throw new ConflictException(`Kode barang "${code}" sudah terdaftar`);
    }

    let room: InventoryRoom | null = null;
    if (dto.roomId) {
      room = await this.roomRepo.findOneBy({ id: dto.roomId });
      if (!room) {
        throw new NotFoundException('Ruangan lokasi barang tidak ditemukan');
      }
    }

    const saved = await this.itemRepo.save(
      this.itemRepo.create({
        code,
        name,
        category: dto.category?.trim() || 'Umum',
        roomId: room?.id ?? null,
        quantity: dto.quantity,
        minStock: dto.minStock ?? 0,
        unit: dto.unit?.trim() || 'unit',
        condition: dto.condition ?? 'baik',
        notes: dto.notes?.trim() || null,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'inventory.item_created',
      entity: 'inventory.items',
      entityId: saved.id,
      meta: { code, name, quantity: saved.quantity },
    });

    return {
      id: saved.id,
      code: saved.code,
      name: saved.name,
      category: saved.category,
      roomId: saved.roomId,
      roomName: room?.name ?? null,
      quantity: saved.quantity,
      minStock: saved.minStock,
      isLowStock: saved.quantity <= saved.minStock && saved.minStock > 0,
      unit: saved.unit,
      condition: saved.condition,
      notes: saved.notes,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async adjustStock(
    itemId: string,
    dto: AdjustItemStockDto,
    actorUserId: string,
  ): Promise<InventoryItemView> {
    const existing = await this.itemRepo.findOne({
      where: { id: itemId },
      relations: { room: true },
    });
    if (!existing) {
      throw new NotFoundException('Barang tidak ditemukan');
    }

    const prevQty = existing.quantity;
    existing.quantity = dto.quantity;
    if (dto.condition) {
      existing.condition = dto.condition;
    }
    const saved = await this.itemRepo.save(existing);

    await this.auditService.record({
      actorUserId,
      action: 'inventory.item_stock_adjusted',
      entity: 'inventory.items',
      entityId: saved.id,
      meta: { prevQty, nextQty: saved.quantity, condition: saved.condition },
    });

    return {
      id: saved.id,
      code: saved.code,
      name: saved.name,
      category: saved.category,
      roomId: saved.roomId,
      roomName: existing.room?.name ?? null,
      quantity: saved.quantity,
      minStock: saved.minStock,
      isLowStock: saved.quantity <= saved.minStock && saved.minStock > 0,
      unit: saved.unit,
      condition: saved.condition,
      notes: saved.notes,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async deleteItem(itemId: string, actorUserId: string): Promise<void> {
    const existing = await this.itemRepo.findOneBy({ id: itemId });
    if (!existing) {
      throw new NotFoundException('Barang tidak ditemukan');
    }
    await this.itemRepo.delete({ id: itemId });
    await this.auditService.record({
      actorUserId,
      action: 'inventory.item_deleted',
      entity: 'inventory.items',
      entityId: itemId,
      meta: { code: existing.code },
    });
  }
}
