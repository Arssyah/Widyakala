import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates role and application access-control tables in the `core` schema.
 */
export class CreateAccessTables1765246800000 implements MigrationInterface {
  public readonly name = 'CreateAccessTables1765246800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "core"."roles" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "name" text NOT NULL,
        CONSTRAINT "pk_core_roles_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_core_roles_code" UNIQUE ("code")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "core"."user_roles" (
        "user_id" uuid NOT NULL,
        "role_id" uuid NOT NULL,
        CONSTRAINT "pk_core_user_roles" PRIMARY KEY ("user_id", "role_id"),
        CONSTRAINT "fk_core_user_roles_user_id" FOREIGN KEY ("user_id")
          REFERENCES "core"."users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_core_user_roles_role_id" FOREIGN KEY ("role_id")
          REFERENCES "core"."roles"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_core_user_roles_role_id"
      ON "core"."user_roles" ("role_id")
    `);

    await queryRunner.query(`
      CREATE TABLE "core"."apps" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "name" text NOT NULL,
        "is_enabled" boolean NOT NULL DEFAULT false,
        CONSTRAINT "pk_core_apps_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_core_apps_code" UNIQUE ("code")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "core"."role_app_access" (
        "role_id" uuid NOT NULL,
        "app_id" uuid NOT NULL,
        CONSTRAINT "pk_core_role_app_access" PRIMARY KEY ("role_id", "app_id"),
        CONSTRAINT "fk_core_role_app_access_role_id" FOREIGN KEY ("role_id")
          REFERENCES "core"."roles"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_core_role_app_access_app_id" FOREIGN KEY ("app_id")
          REFERENCES "core"."apps"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_core_role_app_access_app_id"
      ON "core"."role_app_access" ("app_id")
    `);

    await queryRunner.query(`
      CREATE TABLE "core"."user_app_access" (
        "user_id" uuid NOT NULL,
        "app_id" uuid NOT NULL,
        "is_allowed" boolean NOT NULL,
        CONSTRAINT "pk_core_user_app_access" PRIMARY KEY ("user_id", "app_id"),
        CONSTRAINT "fk_core_user_app_access_user_id" FOREIGN KEY ("user_id")
          REFERENCES "core"."users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_core_user_app_access_app_id" FOREIGN KEY ("app_id")
          REFERENCES "core"."apps"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_core_user_app_access_app_id"
      ON "core"."user_app_access" ("app_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."user_app_access"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."role_app_access"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."apps"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."user_roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."roles"`);
  }
}
