import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePublicSiteSchema1765365600000 implements MigrationInterface {
  name = 'CreatePublicSiteSchema1765365600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "public_site"`);

    await queryRunner.query(`
      CREATE TABLE "public_site"."school_profile" (
        "id" integer NOT NULL DEFAULT 1,
        "tagline" text NULL,
        "about" text NULL,
        "vision" text NULL,
        "mission" text NULL,
        "address" text NULL,
        "phone" text NULL,
        "email" text NULL,
        "ppdb_open" boolean NOT NULL DEFAULT true,
        "ppdb_academic_year" text NULL,
        "ppdb_info" text NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_public_school_profile_id" PRIMARY KEY ("id"),
        CONSTRAINT "chk_public_school_profile_singleton" CHECK ("id" = 1)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "public_site"."ppdb_applications" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "registration_code" text NOT NULL,
        "academic_year_label" text NOT NULL,
        "student_full_name" text NOT NULL,
        "birth_date" date NOT NULL,
        "gender" text NOT NULL,
        "previous_school" text NULL,
        "guardian_name" text NOT NULL,
        "guardian_phone" text NOT NULL,
        "address" text NULL,
        "status" text NOT NULL DEFAULT 'submitted',
        "review_note" text NULL,
        "reviewed_by" uuid NULL,
        "reviewed_at" timestamptz NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_public_ppdb_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_public_ppdb_code" UNIQUE ("registration_code"),
        CONSTRAINT "chk_public_ppdb_gender" CHECK ("gender" IN ('L', 'P')),
        CONSTRAINT "chk_public_ppdb_status" CHECK (
          "status" IN ('submitted', 'verified', 'accepted', 'rejected')
        ),
        CONSTRAINT "fk_public_ppdb_reviewed_by" FOREIGN KEY ("reviewed_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_public_ppdb_status_created"
      ON "public_site"."ppdb_applications" ("status", "created_at")
    `);

    await queryRunner.query(`
      CREATE TABLE "public_site"."job_vacancies" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "title" text NOT NULL,
        "role_type" text NOT NULL DEFAULT 'guru',
        "employment_type" text NOT NULL DEFAULT 'tetap',
        "description" text NOT NULL,
        "requirements" text NULL,
        "deadline" date NULL,
        "contact_info" text NULL,
        "is_open" boolean NOT NULL DEFAULT true,
        "created_by" uuid NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_public_jobs_id" PRIMARY KEY ("id"),
        CONSTRAINT "chk_public_jobs_role" CHECK ("role_type" IN ('guru', 'staff', 'lainnya')),
        CONSTRAINT "fk_public_jobs_created_by" FOREIGN KEY ("created_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "public_site"."job_vacancies"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "public_site"."idx_public_ppdb_status_created"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "public_site"."ppdb_applications"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "public_site"."school_profile"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "public_site"`);
  }
}
