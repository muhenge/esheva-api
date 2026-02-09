import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDeletedFieldsToUser1770627079388 implements MigrationInterface {
    name = 'AddDeletedFieldsToUser1770627079388'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pictures" DROP CONSTRAINT "FK_9c89b9c7c4b7c5f0d4c1e3a3b2a"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "deletedAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "users" ADD "deletedReason" character varying(50)`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_users_slug" ON "users" ("slug") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_users_username" ON "users" ("username") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_users_email" ON "users" ("email") `);
        await queryRunner.query(`ALTER TABLE "pictures" ADD CONSTRAINT "FK_3268c0e6819a88408693eb2963c" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pictures" DROP CONSTRAINT "FK_3268c0e6819a88408693eb2963c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_users_email"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_users_username"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_users_slug"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "deletedReason"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "deletedAt"`);
        await queryRunner.query(`ALTER TABLE "pictures" ADD CONSTRAINT "FK_9c89b9c7c4b7c5f0d4c1e3a3b2a" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
