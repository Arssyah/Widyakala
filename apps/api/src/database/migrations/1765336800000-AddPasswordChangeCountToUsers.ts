import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPasswordChangeCountToUsers1765336800000 implements MigrationInterface {
  name = 'AddPasswordChangeCountToUsers1765336800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "core"."users"
      ADD COLUMN "password_change_count" integer NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "core"."users"
      DROP COLUMN "password_change_count"
    `);
  }
}
