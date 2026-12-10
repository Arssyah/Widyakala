import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, type Repository } from 'typeorm';
import { Student } from '../academic/entities/student.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { User } from '../users/entities/user.entity.js';
import type {
  CreateBookDto,
  CreateLoanDto,
  CreateReadingLogDto,
} from './dto/library.dto.js';
import { BookLoan, type BookLoanStatus } from './entities/book-loan.entity.js';
import { LibraryBook } from './entities/library-book.entity.js';
import { ReadingLog } from './entities/reading-log.entity.js';

export interface BookLoanView {
  id: string;
  bookId: string;
  bookCode: string;
  bookTitle: string;
  borrowerUserId: string;
  borrowerLoginId: string;
  borrowerName: string;
  borrowedOn: string;
  dueOn: string;
  returnedOn: string | null;
  status: BookLoanStatus;
  isOverdue: boolean;
  notes: string | null;
}

export interface ReadingLogView {
  id: string;
  studentId: string;
  studentNis: string;
  studentName: string;
  bookId: string | null;
  bookTitle: string;
  readOn: string;
  summary: string | null;
}

@Injectable()
export class LibraryService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(LibraryBook)
    private readonly bookRepo: Repository<LibraryBook>,
    @InjectRepository(BookLoan)
    private readonly loanRepo: Repository<BookLoan>,
    @InjectRepository(ReadingLog)
    private readonly readingRepo: Repository<ReadingLog>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Student)
    private readonly studentRepo: Repository<Student>,
    private readonly auditService: AuditService,
  ) {}

  async listBooks(): Promise<LibraryBook[]> {
    return this.bookRepo.find({ order: { code: 'ASC' } });
  }

  async createBook(
    dto: CreateBookDto,
    actorUserId: string,
  ): Promise<LibraryBook> {
    const code = dto.code.trim().toUpperCase();
    const title = dto.title.trim();
    if (!code || !title) {
      throw new BadRequestException('Kode dan judul buku wajib diisi');
    }

    const dup = await this.bookRepo.findOneBy({ code });
    if (dup) {
      throw new ConflictException(`Kode buku "${code}" sudah terdaftar`);
    }

    const saved = await this.bookRepo.save(
      this.bookRepo.create({
        code,
        isbn: dto.isbn?.trim() || null,
        title,
        author: dto.author?.trim() || null,
        publisher: dto.publisher?.trim() || null,
        publishYear: dto.publishYear ?? null,
        category: dto.category?.trim() || 'Umum',
        acquisitionType: dto.acquisitionType ?? 'baru',
        totalCopies: dto.totalCopies,
        availableCopies: dto.totalCopies,
        shelfLocation: dto.shelfLocation?.trim() || null,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'library.book_created',
      entity: 'library.books',
      entityId: saved.id,
      meta: { code, title, acquisitionType: saved.acquisitionType },
    });

    return saved;
  }

  async deleteBook(bookId: string, actorUserId: string): Promise<void> {
    const existing = await this.bookRepo.findOneBy({ id: bookId });
    if (!existing) {
      throw new NotFoundException('Buku tidak ditemukan');
    }
    await this.bookRepo.delete({ id: bookId });
    await this.auditService.record({
      actorUserId,
      action: 'library.book_deleted',
      entity: 'library.books',
      entityId: bookId,
      meta: { code: existing.code },
    });
  }

  async listLoans(): Promise<BookLoanView[]> {
    const rows = await this.loanRepo.find({
      relations: { book: true, borrower: true },
      order: { createdAt: 'DESC' },
      take: 150,
    });
    const today = new Date().toISOString().slice(0, 10);
    return rows.map((r) => ({
      id: r.id,
      bookId: r.bookId,
      bookCode: r.book.code,
      bookTitle: r.book.title,
      borrowerUserId: r.borrowerUserId,
      borrowerLoginId: r.borrower.loginId,
      borrowerName: r.borrower.fullName,
      borrowedOn: r.borrowedOn,
      dueOn: r.dueOn,
      returnedOn: r.returnedOn,
      status: r.status,
      isOverdue: r.status === 'borrowed' && today > r.dueOn,
      notes: r.notes,
    }));
  }

  async borrowBook(
    dto: CreateLoanDto,
    actorUserId: string,
  ): Promise<BookLoanView> {
    const borrowedOn = dto.borrowedOn ?? new Date().toISOString().slice(0, 10);
    if (dto.dueOn < borrowedOn) {
      throw new BadRequestException(
        'Tanggal jatuh tempo tidak boleh sebelum tanggal pinjam',
      );
    }

    const borrower = await this.userRepo.findOneBy({ id: dto.borrowerUserId });
    if (!borrower || !borrower.isActive) {
      throw new NotFoundException('Akun peminjam tidak ditemukan atau nonaktif');
    }

    const { loan, book } = await this.dataSource.transaction(async (manager) => {
      const targetBook = await manager.findOneBy(LibraryBook, { id: dto.bookId });
      if (!targetBook) {
        throw new NotFoundException('Buku tidak ditemukan');
      }
      if (targetBook.availableCopies <= 0) {
        throw new BadRequestException(
          `Stok buku "${targetBook.title}" sedang habis dipinjam`,
        );
      }

      targetBook.availableCopies -= 1;
      await manager.save(LibraryBook, targetBook);

      const savedLoan = await manager.save(
        BookLoan,
        manager.create(BookLoan, {
          bookId: targetBook.id,
          borrowerUserId: borrower.id,
          borrowedOn,
          dueOn: dto.dueOn,
          returnedOn: null,
          status: 'borrowed',
          notes: dto.notes?.trim() || null,
          recordedBy: actorUserId,
        }),
      );

      return { loan: savedLoan, book: targetBook };
    });

    await this.auditService.record({
      actorUserId,
      action: 'library.book_borrowed',
      entity: 'library.book_loans',
      entityId: loan.id,
      meta: { bookId: book.id, borrowerUserId: borrower.id },
    });

    return {
      id: loan.id,
      bookId: book.id,
      bookCode: book.code,
      bookTitle: book.title,
      borrowerUserId: borrower.id,
      borrowerLoginId: borrower.loginId,
      borrowerName: borrower.fullName,
      borrowedOn: loan.borrowedOn,
      dueOn: loan.dueOn,
      returnedOn: null,
      status: loan.status,
      isOverdue: false,
      notes: loan.notes,
    };
  }

  async returnBook(loanId: string, actorUserId: string): Promise<{ ok: true }> {
    const today = new Date().toISOString().slice(0, 10);

    await this.dataSource.transaction(async (manager) => {
      const loan = await manager.findOneBy(BookLoan, { id: loanId });
      if (!loan) {
        throw new NotFoundException('Data peminjaman tidak ditemukan');
      }
      if (loan.status === 'returned') {
        return;
      }

      loan.status = 'returned';
      loan.returnedOn = today;
      await manager.save(BookLoan, loan);

      const book = await manager.findOneBy(LibraryBook, { id: loan.bookId });
      if (book && book.availableCopies < book.totalCopies) {
        book.availableCopies += 1;
        await manager.save(LibraryBook, book);
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'library.book_returned',
      entity: 'library.book_loans',
      entityId: loanId,
      meta: { returnedOn: today },
    });

    return { ok: true };
  }

  async listReadingLogs(): Promise<ReadingLogView[]> {
    const rows = await this.readingRepo.find({
      relations: { student: { user: true } },
      order: { readOn: 'DESC', createdAt: 'DESC' },
      take: 150,
    });
    return rows.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      studentNis: r.student.user.loginId,
      studentName: r.student.user.fullName,
      bookId: r.bookId,
      bookTitle: r.bookTitle,
      readOn: r.readOn,
      summary: r.summary,
    }));
  }

  async createReadingLog(
    dto: CreateReadingLogDto,
    actorUserId: string,
  ): Promise<ReadingLogView> {
    const student = await this.studentRepo.findOne({
      where: { userId: dto.studentId },
      relations: { user: true },
    });
    if (!student) {
      throw new NotFoundException('Murid tidak ditemukan');
    }

    let book: LibraryBook | null = null;
    if (dto.bookId) {
      book = await this.bookRepo.findOneBy({ id: dto.bookId });
      if (!book) {
        throw new NotFoundException('Buku katalog tidak ditemukan');
      }
    }

    const bookTitle = book?.title ?? dto.bookTitle?.trim() ?? '';
    if (!bookTitle) {
      throw new BadRequestException('Pilih buku katalog atau isi judul buku bacaan');
    }

    const readOn = dto.readOn ?? new Date().toISOString().slice(0, 10);
    const saved = await this.readingRepo.save(
      this.readingRepo.create({
        studentId: student.userId,
        bookId: book?.id ?? null,
        bookTitle,
        readOn,
        summary: dto.summary?.trim() || null,
        recordedBy: actorUserId,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'library.reading_logged',
      entity: 'library.reading_logs',
      entityId: saved.id,
      meta: { studentId: student.userId, bookTitle },
    });

    return {
      id: saved.id,
      studentId: student.userId,
      studentNis: student.user.loginId,
      studentName: student.user.fullName,
      bookId: saved.bookId,
      bookTitle: saved.bookTitle,
      readOn: saved.readOn,
      summary: saved.summary,
    };
  }

  async deleteReadingLog(id: string, actorUserId: string): Promise<void> {
    const existing = await this.readingRepo.findOneBy({ id });
    if (!existing) {
      throw new NotFoundException('Catatan bacaan tidak ditemukan');
    }
    await this.readingRepo.delete({ id });
    await this.auditService.record({
      actorUserId,
      action: 'library.reading_deleted',
      entity: 'library.reading_logs',
      entityId: id,
      meta: {},
    });
  }
}
