import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RequireApp } from '../access/decorators/require-app.decorator.js';
import { RequireRoles } from '../access/decorators/require-roles.decorator.js';
import { AppAccessGuard } from '../access/guards/app-access.guard.js';
import { RolesGuard } from '../access/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  AdjustItemStockDto,
  CreateInventoryItemDto,
  CreateProcurementDto,
  CreateRoomDto,
  CreateRoomRentalDto,
  UpdateProcurementStatusDto,
  UpdateRentalStatusDto,
} from './dto/inventory.dto.js';
import type { InventoryRoom } from './entities/inventory-room.entity.js';
import {
  InventoryOperationsService,
  type ProcurementView,
  type RoomRentalView,
} from './inventory-operations.service.js';
import {
  type InventoryItemView,
  InventoryService,
} from './inventory.service.js';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('inventory')
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly operationsService: InventoryOperationsService,
  ) {}

  @Get('rooms')
  async listRooms(): Promise<{ rooms: InventoryRoom[] }> {
    const rooms = await this.inventoryService.listRooms();
    return { rooms };
  }

  @Post('rooms')
  @RequireRoles('admin', 'staff')
  async createRoom(
    @Body() dto: CreateRoomDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ room: InventoryRoom }> {
    const room = await this.inventoryService.createRoom(dto, actor.id);
    return { room };
  }

  @Delete('rooms/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async deleteRoom(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.inventoryService.deleteRoom(id, actor.id);
    return { ok: true };
  }

  @Get('items')
  async listItems(): Promise<{ items: InventoryItemView[] }> {
    const items = await this.inventoryService.listItems();
    return { items };
  }

  @Post('items')
  @RequireRoles('admin', 'staff')
  async createItem(
    @Body() dto: CreateInventoryItemDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ item: InventoryItemView }> {
    const item = await this.inventoryService.createItem(dto, actor.id);
    return { item };
  }

  @Patch('items/:id/stock')
  @RequireRoles('admin', 'staff')
  async adjustStock(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdjustItemStockDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ item: InventoryItemView }> {
    const item = await this.inventoryService.adjustStock(id, dto, actor.id);
    return { item };
  }

  @Delete('items/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async deleteItem(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.inventoryService.deleteItem(id, actor.id);
    return { ok: true };
  }

  @Get('procurements')
  async listProcurements(): Promise<{ items: ProcurementView[] }> {
    const items = await this.operationsService.listProcurements();
    return { items };
  }

  @Post('procurements')
  @RequireRoles('admin', 'staff', 'guru', 'wali_kelas', 'kepala_sekolah')
  async createProcurement(
    @Body() dto: CreateProcurementDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ item: ProcurementView }> {
    const item = await this.operationsService.createProcurement(dto, actor.id);
    return { item };
  }

  @Patch('procurements/:id/status')
  @RequireRoles('admin', 'kepala_sekolah')
  async updateProcurementStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProcurementStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    return this.operationsService.updateProcurementStatus(id, dto, actor.id);
  }

  @Get('rentals')
  async listRentals(): Promise<{ rentals: RoomRentalView[] }> {
    const rentals = await this.operationsService.listRentals();
    return { rentals };
  }

  @Post('rentals')
  @RequireRoles('admin', 'staff')
  async createRental(
    @Body() dto: CreateRoomRentalDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ rental: RoomRentalView }> {
    const rental = await this.operationsService.createRental(dto, actor.id);
    return { rental };
  }

  @Patch('rentals/:id/status')
  @RequireRoles('admin', 'kepala_sekolah')
  async updateRentalStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRentalStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    return this.operationsService.updateRentalStatus(id, dto, actor.id);
  }
}
