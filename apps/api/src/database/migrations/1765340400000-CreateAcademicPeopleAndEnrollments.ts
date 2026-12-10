import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAcademicPeopleAndEnrollments1765340400000
  implements MigrationInterface
{
  name = 'CreateAcademicPeopleAndEnrollments1765340400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "academic"."students" (
        "user_id" uuid NOT NULL,
        "birth_date" date NULL,
        "gender" text NULL,
        CONSTRAINT "pk_academic_students_user_id" PRIMARY KEY ("user_id"),
        CONSTRAINT "chk_academic_students_gender" CHECK (
          "gender" IS NULL OR "gender" IN ('L', 'P')
        ),
        CONSTRAINT "fk_academic_students_user_id" FOREIGN KEY ("user_id")
          REFERENCES "core"."users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "academic"."teachers" (
        "user_id" uuid NOT NULL,
        CONSTRAINT "pk_academic_teachers_user_id" PRIMARY KEY ("user_id"),
        CONSTRAINT "fk_academic_teachers_user_id" FOREIGN KEY ("user_id")
          REFERENCES "core"."users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "academic"."guardians" (
        "user_id" uuid NOT NULL,
        "phone" text NULL,
        CONSTRAINT "pk_academic_guardians_user_id" PRIMARY KEY ("user_id"),
        CONSTRAINT "fk_academic_guardians_user_id" FOREIGN KEY ("user_id")
          REFERENCES "core"."users"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "academic"."student_guardians" (
        "student_id" uuid NOT NULL,
        "guardian_id" uuid NOT NULL,
        "relation" text NOT NULL DEFAULT 'Wali',
        CONSTRAINT "pk_academic_student_guardians" PRIMARY KEY ("student_id", "guardian_id"),
        CONSTRAINT "fk_academic_student_guardians_student" FOREIGN KEY ("student_id")
          REFERENCES "academic"."students"("user_id") ON DELETE CASCADE,
        CONSTRAINT "fk_academic_student_guardians_guardian" FOREIGN KEY ("guardian_id")
          REFERENCES "academic"."guardians"("user_id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_academic_student_guardians_guardian"
      ON "academic"."student_guardians" ("guardian_id")
    `);

    await queryRunner.query(`
      CREATE TABLE "academic"."class_students" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "class_id" uuid NOT NULL,
        "student_id" uuid NOT NULL,
        "joined_on" date NOT NULL DEFAULT CURRENT_DATE,
        "left_on" date NULL,
        CONSTRAINT "pk_academic_class_students_id" PRIMARY KEY ("id"),
        CONSTRAINT "chk_academic_class_students_dates" CHECK (
          "left_on" IS NULL OR "left_on" >= "joined_on"
        ),
        CONSTRAINT "fk_academic_class_students_class" FOREIGN KEY ("class_id")
          REFERENCES "academic"."classes"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_academic_class_students_student" FOREIGN KEY ("student_id")
          REFERENCES "academic"."students"("user_id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_academic_class_students_active"
      ON "academic"."class_students" ("class_id", "student_id")
      WHERE "left_on" IS NULL
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_academic_class_students_student"
      ON "academic"."class_students" ("student_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "academic"."idx_academic_class_students_student"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "academic"."uq_academic_class_students_active"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."class_students"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "academic"."idx_academic_student_guardians_guardian"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."student_guardians"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."guardians"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."teachers"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "academic"."students"`);
  }
}
