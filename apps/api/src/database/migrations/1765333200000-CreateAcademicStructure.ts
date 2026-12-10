import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates the `academic` schema and core academic structure tables
 * (`academic_years`, `semesters`, `subjects`, `classes`, `class_subjects`).
 */
export class CreateAcademicStructure1765333200000 implements MigrationInterface {
  public readonly name = 'CreateAcademicStructure1765333200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "academic"`);

    await queryRunner.query(`
      CREATE TABLE "academic"."academic_years" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" text NOT NULL,
        "starts_on" date NOT NULL,
        "ends_on" date NOT NULL,
        "is_active" boolean NOT NULL DEFAULT false,
        CONSTRAINT "pk_academic_years_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_academic_years_name" UNIQUE ("name"),
        CONSTRAINT "chk_academic_years_dates" CHECK ("starts_on" < "ends_on")
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_academic_years_single_active"
      ON "academic"."academic_years" ("is_active")
      WHERE "is_active" = true
    `);

    await queryRunner.query(`
      CREATE TABLE "academic"."semesters" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "academic_year_id" uuid NOT NULL,
        "name" text NOT NULL,
        "is_active" boolean NOT NULL DEFAULT false,
        CONSTRAINT "pk_academic_semesters_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_academic_semesters_year_name" UNIQUE ("academic_year_id", "name"),
        CONSTRAINT "fk_academic_semesters_year_id" FOREIGN KEY ("academic_year_id")
          REFERENCES "academic"."academic_years"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_academic_semesters_single_active"
      ON "academic"."semesters" ("is_active")
      WHERE "is_active" = true
    `);

    await queryRunner.query(`
      CREATE TABLE "academic"."subjects" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "name" text NOT NULL,
        "level_code" text NOT NULL,
        CONSTRAINT "pk_academic_subjects_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_academic_subjects_code_level" UNIQUE ("code", "level_code")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "academic"."classes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "academic_year_id" uuid NOT NULL,
        "name" text NOT NULL,
        "level_code" text NOT NULL,
        "grade_number" integer NOT NULL,
        "homeroom_teacher_id" uuid NULL,
        CONSTRAINT "pk_academic_classes_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_academic_classes_year_name" UNIQUE ("academic_year_id", "name"),
        CONSTRAINT "chk_academic_classes_grade_number" CHECK ("grade_number" BETWEEN 1 AND 12),
        CONSTRAINT "fk_academic_classes_year_id" FOREIGN KEY ("academic_year_id")
          REFERENCES "academic"."academic_years"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_academic_classes_homeroom_teacher_id" FOREIGN KEY ("homeroom_teacher_id")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "academic"."class_subjects" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "class_id" uuid NOT NULL,
        "subject_id" uuid NOT NULL,
        "teacher_id" uuid NULL,
        CONSTRAINT "pk_academic_class_subjects_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_academic_class_subjects_class_subject" UNIQUE ("class_id", "subject_id"),
        CONSTRAINT "fk_academic_class_subjects_class_id" FOREIGN KEY ("class_id")
          REFERENCES "academic"."classes"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_academic_class_subjects_subject_id" FOREIGN KEY ("subject_id")
          REFERENCES "academic"."subjects"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_academic_class_subjects_teacher_id" FOREIGN KEY ("teacher_id")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."class_subjects"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."classes"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."subjects"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."semesters"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."academic_years"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "academic"`);
  }
}
