import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Initial migration: creates the `core` schema and `core.users` table
 * so it can be cleanly applied and reverted on an empty database.
 */
export class CreateCoreUsers1765156800000 implements MigrationInterface {
  public readonly name = 'CreateCoreUsers1765156800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "core"`);
    await queryRunner.query(`
      CREATE TABLE "core"."users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "login_id" text NOT NULL,
        "user_type" text NOT NULL,
        "full_name" text NOT NULL,
        "password_hash" text NOT NULL,
        "must_change_password" boolean NOT NULL DEFAULT true,
        "is_active" boolean NOT NULL DEFAULT true,
        "last_login_at" timestamptz NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_core_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_core_users_login_id" UNIQUE ("login_id"),
        CONSTRAINT "chk_core_users_user_type" CHECK (
          "user_type" IN ('student', 'teacher', 'guardian', 'staff', 'admin')
        )
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."users"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "core"`);
  }
}
