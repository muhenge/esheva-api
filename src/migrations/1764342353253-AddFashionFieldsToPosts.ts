// src/migrations/1764342353253-AddFashionFieldsToPosts.ts
import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFashionFieldsToPosts1764342353253 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create new enum types for fashion fields
        await queryRunner.query(`
            CREATE TYPE "public"."condition_enum" AS ENUM ('NEW', 'LIKE_NEW', 'GOOD', 'FAIR')
        `);

        await queryRunner.query(`
            CREATE TYPE "public"."size_enum" AS ENUM ('XS', 'S', 'M', 'L', 'XL', 'XXL', 'ONE_SIZE')
        `);

        await queryRunner.query(`
            CREATE TYPE "public"."color_enum" AS ENUM (
                'BLACK', 'WHITE', 'RED', 'BLUE', 'GREEN', 'YELLOW',
                'ORANGE', 'PURPLE', 'PINK', 'BROWN', 'GRAY', 'BEIGE',
                'NAVY', 'GOLD', 'SILVER', 'MULTICOLOR', 'OTHER'
            )
        `);

        // Add new columns to posts table
        await queryRunner.query(`
            ALTER TABLE "posts"
            ADD COLUMN "brand" character varying(100),
            ADD COLUMN "size" "public"."size_enum",
            ADD COLUMN "numericSize" character varying(50),
            ADD COLUMN "condition" "public"."condition_enum",
            ADD COLUMN "color" "public"."color_enum",
            ADD COLUMN "fabric" character varying(100),
            ADD COLUMN "styleTags" text
        `);

        // Add indexes for better search performance on fashion fields
        await queryRunner.query(`
            CREATE INDEX "IDX_posts_brand" ON "posts" ("brand")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_posts_size" ON "posts" ("size")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_posts_condition" ON "posts" ("condition")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_posts_color" ON "posts" ("color")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_posts_category_condition" ON "posts" ("category", "condition")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_posts_category_condition"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_posts_color"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_posts_condition"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_posts_size"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_posts_brand"`);

        // Remove new columns
        await queryRunner.query(`
            ALTER TABLE "posts"
            DROP COLUMN "styleTags",
            DROP COLUMN "fabric",
            DROP COLUMN "color",
            DROP COLUMN "condition",
            DROP COLUMN "numericSize",
            DROP COLUMN "size",
            DROP COLUMN "brand"
        `);

        // Revert title, description, and category to nullable
        await queryRunner.query(`
            ALTER TABLE "posts"
            ALTER COLUMN "title" DROP NOT NULL,
            ALTER COLUMN "description" DROP NOT NULL,
            ALTER COLUMN "category" DROP NOT NULL
        `);

        // Drop enum types
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."color_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."size_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."condition_enum"`);
    }
}
