import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { User } from '../users/entities/user.entity.js';
import { AccessController } from './access.controller.js';
import { AccessService } from './access.service.js';
import { AppItem } from './entities/app.entity.js';
import { RoleAppAccess } from './entities/role-app-access.entity.js';
import { Role } from './entities/role.entity.js';
import { UserAppAccess } from './entities/user-app-access.entity.js';
import { UserRole } from './entities/user-role.entity.js';
import { AppAccessGuard } from './guards/app-access.guard.js';
import { RolesGuard } from './guards/roles.guard.js';

@Module({
  imports: [
    AuditModule,
    AuthModule,
    TypeOrmModule.forFeature([
      Role,
      UserRole,
      AppItem,
      RoleAppAccess,
      UserAppAccess,
      User,
    ]),
  ],
  controllers: [AccessController],
  providers: [AccessService, RolesGuard, AppAccessGuard],
  exports: [AccessService, RolesGuard, AppAccessGuard, TypeOrmModule],
})
export class AccessModule {}
