import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { DataSourceOptions } from 'typeorm';
import authConfig from './config/auth.config.js';
import databaseConfig from './config/database.config.js';
import { resolveEnvFilePath } from './config/env.js';
import tenantConfig from './config/tenant.config.js';
import { AcademicModule } from './modules/academic/academic.module.js';
import { AccessModule } from './modules/access/access.module.js';
import { AttendanceModule } from './modules/attendance/attendance.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CorrespondenceModule } from './modules/correspondence/correspondence.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { ImportsModule } from './modules/imports/imports.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { LibraryModule } from './modules/library/library.module.js';
import { PublicSiteModule } from './modules/public-site/public-site.module.js';
import { ReportCardModule } from './modules/report-card/report-card.module.js';
import { TenantModule } from './modules/tenant/tenant.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolveEnvFilePath(),
      load: [databaseConfig, authConfig, tenantConfig],
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'default',
          ttl: 60_000,
          limit: 60,
        },
      ],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService): DataSourceOptions => {
        const dbConfig = configService.get<DataSourceOptions>('database');
        if (!dbConfig) {
          throw new Error('Database configuration is missing');
        }
        return dbConfig;
      },
    }),
    AuditModule,
    AuthModule,
    AccessModule,
    UsersModule,
    AcademicModule,
    ImportsModule,
    AttendanceModule,
    ReportCardModule,
    InventoryModule,
    LibraryModule,
    CorrespondenceModule,
    PublicSiteModule,
    TenantModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
