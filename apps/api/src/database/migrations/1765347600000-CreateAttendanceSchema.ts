import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAttendanceSchema1765347600000 implements MigrationInterface {
  name = 'CreateAttendanceSchema1765347600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "attendance"`);

    await queryRunner.query(`
      CREATE TABLE "attendance"."attendance_records" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "class_id" uuid NOT NULL,
        "student_id" uuid NOT NULL,
        "date" date NOT NULL,
        "status" text NOT NULL,
        "excuse_due_on" date NULL,
        "excuse_status" text NULL,
        "excuse_submitted_at" timestamptz NULL,
        "excuse_verified_by" uuid NULL,
        "excuse_verified_at" timestamptz NULL,
        "note" text NULL,
        "recorded_by" uuid NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_attendance_records_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_attendance_records_student_date" UNIQUE ("student_id", "date"),
        CONSTRAINT "chk_attendance_records_status" CHECK (
          "status" IN ('hadir', 'sakit', 'izin', 'alpa')
        ),
        CONSTRAINT "chk_attendance_records_excuse_status" CHECK (
          "excuse_status" IS NULL OR "excuse_status" IN ('none', 'submitted', 'approved', 'rejected')
        ),
        CONSTRAINT "fk_attendance_records_class" FOREIGN KEY ("class_id")
          REFERENCES "academic"."classes"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_attendance_records_student" FOREIGN KEY ("student_id")
          REFERENCES "academic"."students"("user_id") ON DELETE CASCADE,
        CONSTRAINT "fk_attendance_records_verified_by" FOREIGN KEY ("excuse_verified_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_attendance_records_recorded_by" FOREIGN KEY ("recorded_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_attendance_records_class_date"
      ON "attendance"."attendance_records" ("class_id", "date")
    `);

    await queryRunner.query(`
      CREATE TABLE "attendance"."attendance_excuse_files" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "attendance_record_id" uuid NOT NULL,
        "original_name" text NOT NULL,
        "storage_path" text NOT NULL,
        "mime_type" text NOT NULL,
        "size_bytes" integer NOT NULL,
        "uploaded_by" uuid NULL,
        "uploaded_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        CONSTRAINT "pk_attendance_excuse_files_id" PRIMARY KEY ("id"),
        CONSTRAINT "fk_attendance_excuse_files_record" FOREIGN KEY ("attendance_record_id")
          REFERENCES "attendance"."attendance_records"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_attendance_excuse_files_uploaded_by" FOREIGN KEY ("uploaded_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_attendance_excuse_files_record"
      ON "attendance"."attendance_excuse_files" ("attendance_record_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "attendance"."idx_attendance_excuse_files_record"`,
    );
    await queryRunner.query(
      `DROP TABLE IF EXISTS "attendance"."attendance_excuse_files"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "attendance"."idx_attendance_records_class_date"`,
    );
    await queryRunner.query(
      `DROP TABLE IF EXISTS "attendance"."attendance_records"`,
    );
    await queryRunner.query(`DROP SCHEMA IF EXISTS "attendance"`);
  }
}
