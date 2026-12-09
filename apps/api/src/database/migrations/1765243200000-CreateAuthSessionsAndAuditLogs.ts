import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds account lockout columns to `core.users` and creates `core.auth_sessions`
 * and `core.audit_logs`.
 */
export class CreateAuthSessionsAndAuditLogs1765243200000 implements MigrationInterface {
  public readonly name = 'CreateAuthSessionsAndAuditLogs1765243200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "core"."users"
      ADD COLUMN "failed_login_attempts" integer NOT NULL DEFAULT 0,
      ADD COLUMN "locked_until" timestamptz NULL
    `);

    await queryRunner.query(`
      CREATE TABLE "core"."auth_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "refresh_token_hash" text NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "revoked_at" timestamptz NULL,
        "ip" text NULL,
        "user_agent" text NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_core_auth_sessions_id" PRIMARY KEY ("id"),
        CONSTRAINT "fk_core_auth_sessions_user_id" FOREIGN KEY ("user_id")
          REFERENCES "core"."users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_core_auth_sessions_user_id"
      ON "core"."auth_sessions" ("user_id")
    `);

    await queryRunner.query(`
      CREATE TABLE "core"."audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "actor_user_id" uuid NULL,
        "action" text NOT NULL,
        "entity" text NOT NULL,
        "entity_id" text NULL,
        "meta" jsonb NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_core_audit_logs_id" PRIMARY KEY ("id"),
        CONSTRAINT "fk_core_audit_logs_actor_user_id" FOREIGN KEY ("actor_user_id")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_core_audit_logs_actor_user_id"
      ON "core"."audit_logs" ("actor_user_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_core_audit_logs_created_at"
      ON "core"."audit_logs" ("created_at")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."auth_sessions"`);
    await queryRunner.query(`
      ALTER TABLE "core"."users"
      DROP COLUMN IF EXISTS "locked_until",
      DROP COLUMN IF EXISTS "failed_login_attempts"
    `);
  }
}
