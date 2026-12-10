import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessModule } from '../access/access.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { CorrespondenceController } from './correspondence.controller.js';
import { CorrespondenceService } from './correspondence.service.js';
import { DocumentArchive } from './entities/document-archive.entity.js';
import { LetterTemplate } from './entities/letter-template.entity.js';
import { Letter } from './entities/letter.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([LetterTemplate, Letter, DocumentArchive]),
    AuthModule,
    AccessModule,
    AuditModule,
  ],
  controllers: [CorrespondenceController],
  providers: [CorrespondenceService],
})
export class CorrespondenceModule {}
