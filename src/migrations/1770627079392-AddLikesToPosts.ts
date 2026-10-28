import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLikesToPosts1770627079392 implements MigrationInterface {
  name = 'AddLikesToPosts1770627079392';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "posts"
      ADD COLUMN IF NOT EXISTS "likes" integer NOT NULL DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "posts"
      DROP COLUMN IF EXISTS "likes"
    `);
  }
}
