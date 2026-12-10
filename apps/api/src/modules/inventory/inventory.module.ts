import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessModule } from '../access/access.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { InventoryItem } from './entities/inventory-item.entity.js';
import { InventoryRoom } from './entities/inventory-room.entity.js';
import { ProcurementRequest } from './entities/procurement-request.entity.js';
import { RoomRental } from './entities/room-rental.entity.js';
import { InventoryOperationsService } from './inventory-operations.service.js';
import { InventoryController } from './inventory.controller.js';
import { InventoryService } from './inventory.service.js';

@Module({
  imports: [
    AuthModule,
    AccessModule,
    AuditModule,
    TypeOrmModule.forFeature([
      InventoryRoom,
      InventoryItem,
      ProcurementRequest,
      RoomRental,
    ]),
  ],
  controllers: [InventoryController],
  providers: [InventoryService, InventoryOperationsService],
})
export class InventoryModule {}
