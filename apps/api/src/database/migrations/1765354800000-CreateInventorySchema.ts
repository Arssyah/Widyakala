import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInventorySchema1765354800000 implements MigrationInterface {
  name = 'CreateInventorySchema1765354800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "inventory"`);

    await queryRunner.query(`
      CREATE TABLE "inventory"."rooms" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "name" text NOT NULL,
        "capacity" integer NOT NULL DEFAULT 0,
        "location" text NULL,
        "is_rentable" boolean NOT NULL DEFAULT false,
        "is_active" boolean NOT NULL DEFAULT true,
        "notes" text NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_inv_rooms_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_inv_rooms_code" UNIQUE ("code"),
        CONSTRAINT "chk_inv_rooms_capacity" CHECK ("capacity" >= 0)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."items" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" text NOT NULL,
        "name" text NOT NULL,
        "category" text NOT NULL DEFAULT 'Umum',
        "room_id" uuid NULL,
        "quantity" integer NOT NULL DEFAULT 0,
        "min_stock" integer NOT NULL DEFAULT 0,
        "unit" text NOT NULL DEFAULT 'unit',
        "condition" text NOT NULL DEFAULT 'baik',
        "notes" text NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_inv_items_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_inv_items_code" UNIQUE ("code"),
        CONSTRAINT "chk_inv_items_qty" CHECK ("quantity" >= 0 AND "min_stock" >= 0),
        CONSTRAINT "chk_inv_items_condition" CHECK ("condition" IN ('baik', 'rusak_ringan', 'rusak_berat')),
        CONSTRAINT "fk_inv_items_room" FOREIGN KEY ("room_id")
          REFERENCES "inventory"."rooms"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."procurement_requests" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "item_name" text NOT NULL,
        "category" text NOT NULL DEFAULT 'Umum',
        "quantity" integer NOT NULL,
        "unit" text NOT NULL DEFAULT 'unit',
        "reason" text NULL,
        "status" text NOT NULL DEFAULT 'pending',
        "requested_by" uuid NULL,
        "decided_by" uuid NULL,
        "decision_note" text NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_inv_procurements_id" PRIMARY KEY ("id"),
        CONSTRAINT "chk_inv_procurements_qty" CHECK ("quantity" > 0),
        CONSTRAINT "chk_inv_procurements_status" CHECK ("status" IN ('pending', 'approved', 'rejected', 'fulfilled')),
        CONSTRAINT "fk_inv_procurements_req_by" FOREIGN KEY ("requested_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_inv_procurements_dec_by" FOREIGN KEY ("decided_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "inventory"."room_rentals" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "room_id" uuid NOT NULL,
        "event_name" text NOT NULL,
        "renter_name" text NOT NULL,
        "renter_contact" text NULL,
        "starts_at" timestamptz NOT NULL,
        "ends_at" timestamptz NOT NULL,
        "status" text NOT NULL DEFAULT 'pending',
        "notes" text NULL,
        "created_by" uuid NULL,
        "decided_by" uuid NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_inv_rentals_id" PRIMARY KEY ("id"),
        CONSTRAINT "chk_inv_rentals_time" CHECK ("ends_at" > "starts_at"),
        CONSTRAINT "chk_inv_rentals_status" CHECK ("status" IN ('pending', 'approved', 'rejected', 'cancelled')),
        CONSTRAINT "fk_inv_rentals_room" FOREIGN KEY ("room_id")
          REFERENCES "inventory"."rooms"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_inv_rentals_created_by" FOREIGN KEY ("created_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_inv_rentals_decided_by" FOREIGN KEY ("decided_by")
          REFERENCES "core"."users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_inv_rentals_room_time"
      ON "inventory"."room_rentals" ("room_id", "starts_at", "ends_at")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "inventory"."idx_inv_rentals_room_time"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."room_rentals"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."procurement_requests"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."items"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "inventory"."rooms"`);
    await queryRunner.query(`DROP SCHEMA IF EXISTS "inventory"`);
  }
}
