import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserTable1774000918484 implements MigrationInterface {
  name = 'CreateUserTable1774000918484';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('user', 'admin')`,
    );
    await queryRunner.query(`CREATE TABLE "users"
                             (
                                 "id"           character varying          NOT NULL,
                                 "email"        character varying          NOT NULL,
                                 "password"     character varying          NOT NULL,
                                 "refreshToken" text,
                                 "isEnabled"    boolean                    NOT NULL DEFAULT true,
                                 "name"         character varying,
                                 "role"         "public"."users_role_enum" NOT NULL DEFAULT 'user',
                                 "createdAt"    TIMESTAMP                  NOT NULL DEFAULT now(),
                                 "updatedAt"    TIMESTAMP                  NOT NULL DEFAULT now(),
                                 CONSTRAINT "UQ_users_email" UNIQUE ("email"),
                                 CONSTRAINT "PK_users" PRIMARY KEY ("id")
                             )`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
  }
}
