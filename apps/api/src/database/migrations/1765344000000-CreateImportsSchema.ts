import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateImportsSchema1765344000000 implements MigrationInterface {
  name = 'CreateImportsSchema1765344000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "imports"`);

    await queryRunner.query(`
      CREATE TABLE "imports"."import_batches" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "entity_type" text NOT NULL,
        "file_name" text NOT NULL,
        "total_rows" integer NOT NULL DEFAULT 0,
        "created_rows" integer NOT NULL DEFAULT 0,
        "skipped_rows" integer NOT NULL DEFAULT 0,
        "failed_rows" integer NOT NULL DEFAULT 0,
        "error_report" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "imported_by" uuid NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_imports_batches_id" PRIMARY KEY ("id"),
        CONSTRAINT "chk_imports_batches_entity_type" CHECK (
          "entity_type" IN ('students', 'teachers', 'guardians')
        ),
        CONSTRAINT "fk_imports_batches_imported_by" FOREIGN KEY ("imported_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_imports_batches_created_at"
      ON "imports"."import_batches" ("created_at" DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "imports"."idx_imports_batches_created_at"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "imports"."import_batches"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "imports"`);
  }
}
