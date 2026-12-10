import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLibrarySchema1765358400000 implements MigrationInterface {
  name = 'CreateLibrarySchema1765358400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "library"`);

    await queryRunner.query(`
      CREATE TABLE "library"."books" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "isbn" text NULL,
        "title" text NOT NULL,
        "author" text NULL,
        "publisher" text NULL,
        "publish_year" integer NULL,
        "category" text NOT NULL DEFAULT 'Umum',
        "acquisition_type" text NOT NULL DEFAULT 'baru',
        "total_copies" integer NOT NULL DEFAULT 1,
        "available_copies" integer NOT NULL DEFAULT 1,
        "shelf_location" text NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_lib_books_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_lib_books_code" UNIQUE ("code"),
        CONSTRAINT "chk_lib_books_acq" CHECK ("acquisition_type" IN ('lama', 'baru')),
        CONSTRAINT "chk_lib_books_copies" CHECK (
          "total_copies" >= 0 AND "available_copies" >= 0 AND "available_copies" <= "total_copies"
        )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "library"."book_loans" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "book_id" uuid NOT NULL,
        "borrower_user_id" uuid NOT NULL,
        "borrowed_on" date NOT NULL DEFAULT CURRENT_DATE,
        "due_on" date NOT NULL,
        "returned_on" date NULL,
        "status" text NOT NULL DEFAULT 'borrowed',
        "notes" text NULL,
        "recorded_by" uuid NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_lib_loans_id" PRIMARY KEY ("id"),
        CONSTRAINT "chk_lib_loans_dates" CHECK ("due_on" >= "borrowed_on"),
        CONSTRAINT "chk_lib_loans_status" CHECK ("status" IN ('borrowed', 'returned')),
        CONSTRAINT "fk_lib_loans_book" FOREIGN KEY ("book_id")
          REFERENCES "library"."books"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_lib_loans_borrower" FOREIGN KEY ("borrower_user_id")
          REFERENCES "core"."users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_lib_loans_recorded_by" FOREIGN KEY ("recorded_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_lib_loans_borrower_date"
      ON "library"."book_loans" ("borrower_user_id", "borrowed_on")
    `);

    await queryRunner.query(`
      CREATE TABLE "library"."reading_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "student_id" uuid NOT NULL,
        "book_id" uuid NULL,
        "book_title" text NOT NULL,
        "read_on" date NOT NULL DEFAULT CURRENT_DATE,
        "summary" text NULL,
        "recorded_by" uuid NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_lib_reading_logs_id" PRIMARY KEY ("id"),
        CONSTRAINT "fk_lib_reading_logs_student" FOREIGN KEY ("student_id")
          REFERENCES "academic"."students"("user_id") ON DELETE CASCADE,
        CONSTRAINT "fk_lib_reading_logs_book" FOREIGN KEY ("book_id")
          REFERENCES "library"."books"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_lib_reading_logs_recorded_by" FOREIGN KEY ("recorded_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_lib_reading_logs_student_date"
      ON "library"."reading_logs" ("student_id", "read_on")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "library"."idx_lib_reading_logs_student_date"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "library"."reading_logs"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "library"."idx_lib_loans_borrower_date"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "library"."book_loans"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "library"."books"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "library"`);
  }
}
