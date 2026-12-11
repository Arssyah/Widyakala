import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessModule } from '../access/access.module.js';
import { Role } from '../access/entities/role.entity.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthSession } from '../auth/entities/auth-session.entity.js';
import { UserDeletionRequest } from './entities/user-deletion-request.entity.js';
import { User } from './entities/user.entity.js';
import { UserDeletionRequestsController } from './user-deletion-requests.controller.js';
import { UserDeletionRequestsService } from './user-deletion-requests.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [
    AuthModule,
    AccessModule,
    AuditModule,
    TypeOrmModule.forFeature([
      User,
      UserDeletionRequest,
      AuthSession,
      UserRole,
      Role,
    ]),
  ],
  controllers: [UsersController, UserDeletionRequestsController],
  providers: [UsersService, UserDeletionRequestsService],
  exports: [UsersService, TypeOrmModule],
})
export class UsersModule {}
