import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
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
  CreateBookDto,
  CreateLoanDto,
  CreateReadingLogDto,
} from './dto/library.dto.js';
import type { LibraryBook } from './entities/library-book.entity.js';
import {
  type BookLoanView,
  LibraryService,
  type ReadingLogView,
} from './library.service.js';

@Controller('library')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('library')
export class LibraryController {
  constructor(private readonly libraryService: LibraryService) {}

  @Get('books')
  async listBooks(): Promise<{ books: LibraryBook[] }> {
    const books = await this.libraryService.listBooks();
    return { books };
  }

  @Post('books')
  @RequireRoles('admin', 'pustakawan', 'staff')
  async createBook(
    @Body() dto: CreateBookDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ book: LibraryBook }> {
    const book = await this.libraryService.createBook(dto, actor.id);
    return { book };
  }

  @Delete('books/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'pustakawan')
  async deleteBook(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.libraryService.deleteBook(id, actor.id);
    return { ok: true };
  }

  @Get('loans')
  async listLoans(): Promise<{ loans: BookLoanView[] }> {
    const loans = await this.libraryService.listLoans();
    return { loans };
  }

  @Post('loans')
  @RequireRoles('admin', 'pustakawan', 'staff')
  async borrowBook(
    @Body() dto: CreateLoanDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ loan: BookLoanView }> {
    const loan = await this.libraryService.borrowBook(dto, actor.id);
    return { loan };
  }

  @Post('loans/:id/return')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'pustakawan', 'staff')
  async returnBook(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    return this.libraryService.returnBook(id, actor.id);
  }

  @Get('reading-logs')
  async listReadingLogs(): Promise<{ logs: ReadingLogView[] }> {
    const logs = await this.libraryService.listReadingLogs();
    return { logs };
  }

  @Post('reading-logs')
  @RequireRoles('admin', 'pustakawan', 'guru', 'wali_kelas', 'staff')
  async createReadingLog(
    @Body() dto: CreateReadingLogDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ log: ReadingLogView }> {
    const log = await this.libraryService.createReadingLog(dto, actor.id);
    return { log };
  }

  @Delete('reading-logs/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'pustakawan')
  async deleteReadingLog(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.libraryService.deleteReadingLog(id, actor.id);
    return { ok: true };
  }
}
