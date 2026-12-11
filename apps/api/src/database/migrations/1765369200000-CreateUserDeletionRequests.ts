import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserDeletionRequests1765369200000 implements MigrationInterface {
  name = 'CreateUserDeletionRequests1765369200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "core"."user_deletion_requests" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "target_user_id" uuid NULL,
        "target_login_id" text NOT NULL,
        "target_full_name" text NOT NULL,
        "target_user_type" text NOT NULL,
        "reason" text NOT NULL,
        "related_data_summary" jsonb NOT NULL,
        "status" text NOT NULL DEFAULT 'pending',
        "requested_by" uuid NULL,
        "decided_by" uuid NULL,
        "decision_note" text NULL,
        "decided_at" timestamptz NULL,
        "executed_at" timestamptz NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_core_user_del_req_id" PRIMARY KEY ("id"),
        CONSTRAINT "chk_core_user_del_req_status" CHECK (
          "status" IN ('pending', 'approved', 'rejected', 'cancelled')
        ),
        CONSTRAINT "fk_core_user_del_req_target" FOREIGN KEY ("target_user_id")
          REFERENCES "core"."users"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_core_user_del_req_requester" FOREIGN KEY ("requested_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_core_user_del_req_decider" FOREIGN KEY ("decided_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_core_user_del_req_status"
      ON "core"."user_deletion_requests" ("status", "created_at")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "core"."idx_core_user_del_req_status"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "core"."user_deletion_requests"`);
  }
}
