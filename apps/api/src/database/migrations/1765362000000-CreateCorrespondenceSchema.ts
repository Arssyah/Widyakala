import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCorrespondenceSchema1765362000000 implements MigrationInterface {
  name = 'CreateCorrespondenceSchema1765362000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "correspondence"`);

    await queryRunner.query(`
      CREATE TABLE "correspondence"."letter_templates" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "name" text NOT NULL,
        "category" text NOT NULL DEFAULT 'Umum',
        "number_prefix" text NOT NULL DEFAULT 'SRT',
        "body_template" text NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_by" uuid NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_corr_templates_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_corr_templates_code" UNIQUE ("code"),
        CONSTRAINT "fk_corr_templates_created_by" FOREIGN KEY ("created_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "correspondence"."letters" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "letter_number" text NOT NULL,
        "template_id" uuid NULL,
        "direction" text NOT NULL DEFAULT 'outgoing',
        "subject" text NOT NULL,
        "recipient" text NOT NULL,
        "letter_date" date NOT NULL DEFAULT CURRENT_DATE,
        "rendered_body" text NOT NULL,
        "status" text NOT NULL DEFAULT 'draft',
        "approval_note" text NULL,
        "created_by" uuid NULL,
        "approved_by" uuid NULL,
        "approved_at" timestamptz NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_corr_letters_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_corr_letters_number" UNIQUE ("letter_number"),
        CONSTRAINT "chk_corr_letters_direction" CHECK ("direction" IN ('outgoing', 'incoming')),
        CONSTRAINT "chk_corr_letters_status" CHECK (
          "status" IN ('draft', 'pending_approval', 'approved', 'rejected', 'archived')
        ),
        CONSTRAINT "fk_corr_letters_template" FOREIGN KEY ("template_id")
          REFERENCES "correspondence"."letter_templates"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_corr_letters_created_by" FOREIGN KEY ("created_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_corr_letters_approved_by" FOREIGN KEY ("approved_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_corr_letters_status_date"
      ON "correspondence"."letters" ("status", "letter_date")
    `);

    await queryRunner.query(`
      CREATE TABLE "correspondence"."archives" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "letter_id" uuid NULL,
        "archive_code" text NOT NULL,
        "title" text NOT NULL,
        "category" text NOT NULL DEFAULT 'Surat Resmi',
        "document_date" date NOT NULL DEFAULT CURRENT_DATE,
        "retention_years" integer NOT NULL DEFAULT 10,
        "retention_until" date NOT NULL,
        "original_filename" text NOT NULL,
        "mime_type" text NOT NULL,
        "file_size" integer NOT NULL,
        "storage_path" text NOT NULL,
        "sha256_checksum" text NOT NULL,
        "notes" text NULL,
        "uploaded_by" uuid NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_corr_archives_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_corr_archives_code" UNIQUE ("archive_code"),
        CONSTRAINT "chk_corr_archives_retention" CHECK ("retention_years" >= 1),
        CONSTRAINT "fk_corr_archives_letter" FOREIGN KEY ("letter_id")
          REFERENCES "correspondence"."letters"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_corr_archives_uploaded_by" FOREIGN KEY ("uploaded_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_corr_archives_retention_cat"
      ON "correspondence"."archives" ("retention_until", "category")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "correspondence"."idx_corr_archives_retention_cat"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "correspondence"."archives"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "correspondence"."idx_corr_letters_status_date"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "correspondence"."letters"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "correspondence"."letter_templates"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "correspondence"`);
  }
}
