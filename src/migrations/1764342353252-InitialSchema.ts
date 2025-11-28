// src/migrations/1764342353252-InitialSchema.ts
import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1764342353252 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create enum types first
        await queryRunner.query(`
            CREATE TYPE "public"."post_status_enum" AS ENUM ('AVAILABLE', 'SOLD_OUT', 'ARCHIVED')
        `);

        await queryRunner.query(`
            CREATE TYPE "public"."user_role_enum" AS ENUM ('SELLER', 'VISITOR')
        `);

        // Create users table
        await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "email" character varying(255),
                "firstName" character varying(100) NOT NULL,
                "lastName" character varying(100) NOT NULL,
                "password" character varying(255) NOT NULL,
                "isActive" boolean NOT NULL DEFAULT true,
                "isAdmin" boolean NOT NULL DEFAULT false,
                "isApproved" boolean NOT NULL DEFAULT false,
                "isBlocked" boolean NOT NULL DEFAULT false,
                "isDeleted" boolean NOT NULL DEFAULT false,
                "username" character varying(100) NOT NULL,
                "slug" character varying(100) NOT NULL,
                "phoneNumber" character varying(20) NOT NULL,
                "profileImage" character varying(500),
                "refreshToken" character varying(255),
                "resetCode" character varying(10),
                "resetCodeExpiry" timestamp with time zone,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "role" "public"."user_role_enum" NOT NULL DEFAULT 'SELLER',
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"),
                CONSTRAINT "UQ_3a2f1a9b3b3a9b3a9b3b3a9b3a9" UNIQUE ("slug"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);

        // Create posts table
        await queryRunner.query(`
            CREATE TABLE "posts" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying(255),
                "description" text,
                "price" decimal(10,2) NOT NULL,
                "location" character varying(255),
                "category" character varying(100),
                "authorId" uuid NOT NULL,
                "views" integer NOT NULL DEFAULT 0,
                "status" "public"."post_status_enum" NOT NULL DEFAULT 'AVAILABLE',
                "soldOutAt" timestamp with time zone,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_2829ac61eff60fcec60d7274b6e" PRIMARY KEY ("id")
            )
        `);

        // Create pictures table
        await queryRunner.query(`
            CREATE TABLE "pictures" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "url" character varying(500),
                "postId" uuid NOT NULL,
                CONSTRAINT "PK_7aa5e10dd31983e9f05b9f1fc85" PRIMARY KEY ("id")
            )
        `);

        // Add foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "posts" ADD CONSTRAINT "FK_c5a322ad12a7bf95460c958e80e"
            FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "pictures" ADD CONSTRAINT "FK_9c89b9c7c4b7c5f0d4c1e3a3b2a"
            FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop tables if they exist
        await queryRunner.query('DROP TABLE IF EXISTS "pictures" CASCADE');
        await queryRunner.query('DROP TABLE IF EXISTS "posts" CASCADE');
        await queryRunner.query('DROP TABLE IF EXISTS "users" CASCADE');

        // Drop enum types if they exist
        await queryRunner.query('DROP TYPE IF EXISTS "post_status_enum" CASCADE');
        await queryRunner.query('DROP TYPE IF EXISTS "user_role_enum" CASCADE');
    }
}