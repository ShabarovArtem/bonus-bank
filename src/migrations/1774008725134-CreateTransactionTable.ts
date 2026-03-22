import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTransactionTable1774008725134 implements MigrationInterface {
  name = 'CreateTransactionTable1774008725134';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."transactions_type_enum" AS ENUM('TOP_UP', 'TRANSFER')`,
    );
    await queryRunner.query(`CREATE TABLE "transactions"
                             (
                                 "id"         uuid                              NOT NULL DEFAULT uuid_generate_v4(),
                                 "senderId"   character varying,
                                 "receiverId" character varying                 NOT NULL,
                                 "amount"     numeric(14, 2)                    NOT NULL,
                                 "type"       "public"."transactions_type_enum" NOT NULL,
                                 "createdAt"  TIMESTAMP                         NOT NULL DEFAULT now(),
                                 CONSTRAINT "PK_a219afd8dd77ed80f5a862f1db9" PRIMARY KEY ("id")
                             )`);
    await queryRunner.query(`ALTER TABLE "users"
        ADD "balance" numeric(14, 2) NOT NULL DEFAULT '0'`);
    await queryRunner.query(`ALTER TABLE "transactions"
        ADD CONSTRAINT "FK_transactions_sender" FOREIGN KEY ("senderId") REFERENCES "users" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await queryRunner.query(`ALTER TABLE "transactions"
        ADD CONSTRAINT "FK_transactions_receiver" FOREIGN KEY ("receiverId") REFERENCES "users" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_sender"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_transactions_receiver"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "balance"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TYPE "public"."transactions_type_enum"`);
  }
}
