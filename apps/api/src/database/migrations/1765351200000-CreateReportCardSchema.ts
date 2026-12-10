import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReportCardSchema1765351200000 implements MigrationInterface {
  name = 'CreateReportCardSchema1765351200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "report_card"`);

    await queryRunner.query(`
      CREATE TABLE "report_card"."subject_kkm" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "subject_id" uuid NOT NULL,
        "grade_number" integer NOT NULL,
        "academic_year_id" uuid NOT NULL,
        "kkm" numeric(5,2) NOT NULL,
        "set_by" uuid NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_rc_subject_kkm_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_rc_subject_kkm_scope" UNIQUE ("subject_id", "grade_number", "academic_year_id"),
        CONSTRAINT "chk_rc_subject_kkm_grade" CHECK ("grade_number" BETWEEN 1 AND 12),
        CONSTRAINT "chk_rc_subject_kkm_value" CHECK ("kkm" >= 0 AND "kkm" <= 100),
        CONSTRAINT "fk_rc_subject_kkm_subject" FOREIGN KEY ("subject_id")
          REFERENCES "academic"."subjects"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_subject_kkm_year" FOREIGN KEY ("academic_year_id")
          REFERENCES "academic"."academic_years"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_subject_kkm_set_by" FOREIGN KEY ("set_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "report_card"."grading_periods" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "semester_id" uuid NOT NULL,
        "period" text NOT NULL,
        "is_locked" boolean NOT NULL DEFAULT false,
        "updated_by" uuid NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_rc_grading_periods_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_rc_grading_periods_sem_period" UNIQUE ("semester_id", "period"),
        CONSTRAINT "chk_rc_grading_periods_period" CHECK ("period" IN ('mid', 'final')),
        CONSTRAINT "fk_rc_grading_periods_semester" FOREIGN KEY ("semester_id")
          REFERENCES "academic"."semesters"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_grading_periods_updated_by" FOREIGN KEY ("updated_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "report_card"."grade_entries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "semester_id" uuid NOT NULL,
        "class_subject_id" uuid NOT NULL,
        "student_id" uuid NOT NULL,
        "period" text NOT NULL,
        "score" numeric(5,2) NULL,
        "descriptive_note" text NULL,
        "entered_by" uuid NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_rc_grade_entries_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_rc_grade_entries_unique" UNIQUE ("semester_id", "class_subject_id", "student_id", "period"),
        CONSTRAINT "chk_rc_grade_entries_period" CHECK ("period" IN ('mid', 'final')),
        CONSTRAINT "chk_rc_grade_entries_score" CHECK ("score" IS NULL OR ("score" >= 0 AND "score" <= 100)),
        CONSTRAINT "fk_rc_grade_entries_semester" FOREIGN KEY ("semester_id")
          REFERENCES "academic"."semesters"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_grade_entries_class_subject" FOREIGN KEY ("class_subject_id")
          REFERENCES "academic"."class_subjects"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_grade_entries_student" FOREIGN KEY ("student_id")
          REFERENCES "academic"."students"("user_id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_grade_entries_entered_by" FOREIGN KEY ("entered_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "report_card"."report_cards" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "semester_id" uuid NOT NULL,
        "student_id" uuid NOT NULL,
        "class_id" uuid NOT NULL,
        "period" text NOT NULL,
        "homeroom_note" text NULL,
        "status" text NOT NULL DEFAULT 'draft',
        "finalized_at" timestamptz NULL,
        "finalized_by" uuid NULL,
        "snapshot" jsonb NULL,
        CONSTRAINT "pk_rc_report_cards_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_rc_report_cards_unique" UNIQUE ("semester_id", "student_id", "period"),
        CONSTRAINT "chk_rc_report_cards_period" CHECK ("period" IN ('mid', 'final')),
        CONSTRAINT "chk_rc_report_cards_status" CHECK ("status" IN ('draft', 'final')),
        CONSTRAINT "fk_rc_report_cards_semester" FOREIGN KEY ("semester_id")
          REFERENCES "academic"."semesters"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_report_cards_student" FOREIGN KEY ("student_id")
          REFERENCES "academic"."students"("user_id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_report_cards_class" FOREIGN KEY ("class_id")
          REFERENCES "academic"."classes"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_rc_report_cards_finalized_by" FOREIGN KEY ("finalized_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "report_card"."report_cards"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "report_card"."grade_entries"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "report_card"."grading_periods"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "report_card"."subject_kkm"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "report_card"`);
  }
}
