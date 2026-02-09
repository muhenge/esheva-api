import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPerformanceIndexes1770627079389 implements MigrationInterface {
    name = 'AddPerformanceIndexes1770627079389'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add index on posts table for status and authorId
        await queryRunner.query(`CREATE INDEX "IDX_posts_status_authorId" ON "posts" ("status", "authorId")`);
        
        // Add composite index on users table for status fields
        await queryRunner.query(`CREATE INDEX "IDX_users_status_fields" ON "users" ("isActive", "isBlocked", "isDeleted")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_posts_status_authorId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_users_status_fields"`);
    }
}