import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds optional `starts_on` and `ends_on` date columns to `academic.semesters`
 * so each semester (Ganjil/Genap) can have its own date range and auto-activate.
 */
export class AddDatesToAcademicSemesters1765372800000 implements MigrationInterface {
  public readonly name = 'AddDatesToAcademicSemesters1765372800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "academic"."semesters"
        ADD COLUMN IF NOT EXISTS "starts_on" date NULL,
        ADD COLUMN IF NOT EXISTS "ends_on" date NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "academic"."semesters"
        DROP CONSTRAINT IF EXISTS "chk_academic_semesters_dates",
        ADD CONSTRAINT "chk_academic_semesters_dates"
          CHECK ("starts_on" IS NULL OR "ends_on" IS NULL OR "starts_on" < "ends_on")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "academic"."semesters"
        DROP CONSTRAINT IF EXISTS "chk_academic_semesters_dates"
    `);

    await queryRunner.query(`
      ALTER TABLE "academic"."semesters"
        DROP COLUMN IF EXISTS "ends_on",
        DROP COLUMN IF EXISTS "starts_on"
    `);
  }
}
