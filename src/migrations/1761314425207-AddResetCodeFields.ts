import { MigrationInterface, QueryRunner } from "typeorm";

export class AddResetCodeFields1761314425207 implements MigrationInterface {
    name = 'AddResetCodeFields1761314425207'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`resetCode\` varchar(10) NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`resetCodeExpiry\` datetime NULL`);
        await queryRunner.query(`ALTER TABLE \`pictures\` DROP FOREIGN KEY \`FK_3268c0e6819a88408693eb2963c\``);
        await queryRunner.query(`ALTER TABLE \`pictures\` DROP COLUMN \`url\``);
        await queryRunner.query(`ALTER TABLE \`pictures\` ADD \`url\` varchar(500) NULL`);
        await queryRunner.query(`ALTER TABLE \`pictures\` DROP COLUMN \`postId\``);
        await queryRunner.query(`ALTER TABLE \`pictures\` ADD \`postId\` varchar(36) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP FOREIGN KEY \`FK_c5a322ad12a7bf95460c958e80e\``);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP COLUMN \`description\``);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD \`description\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP COLUMN \`price\``);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD \`price\` decimal(10,2) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP COLUMN \`category\``);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD \`category\` varchar(100) NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP COLUMN \`authorId\``);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD \`authorId\` varchar(36) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`firstName\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`firstName\` varchar(100) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`lastName\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`lastName\` varchar(100) NOT NULL`);
        await queryRunner.query(`DROP INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`username\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`username\` varchar(100) NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_users_username\` ON \`users\` (\`username\`)`);
        await queryRunner.query(`DROP INDEX \`IDX_bc0c27d77ee64f0a097a5c269b\` ON \`users\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`slug\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`slug\` varchar(100) NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_users_slug\` ON \`users\` (\`slug\`)`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`phoneNumber\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`phoneNumber\` varchar(20) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`profileImage\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`profileImage\` varchar(500) NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\` (\`username\`)`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_bc0c27d77ee64f0a097a5c269b\` ON \`users\` (\`slug\`)`);
        await queryRunner.query(`ALTER TABLE \`pictures\` ADD CONSTRAINT \`FK_3268c0e6819a88408693eb2963c\` FOREIGN KEY (\`postId\`) REFERENCES \`posts\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD CONSTRAINT \`FK_c5a322ad12a7bf95460c958e80e\` FOREIGN KEY (\`authorId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`posts\` DROP FOREIGN KEY \`FK_c5a322ad12a7bf95460c958e80e\``);
        await queryRunner.query(`ALTER TABLE \`pictures\` DROP FOREIGN KEY \`FK_3268c0e6819a88408693eb2963c\``);
        await queryRunner.query(`DROP INDEX \`IDX_bc0c27d77ee64f0a097a5c269b\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`profileImage\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`profileImage\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`phoneNumber\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`phoneNumber\` varchar(255) NOT NULL`);
        await queryRunner.query(`DROP INDEX \`IDX_users_slug\` ON \`users\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`slug\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`slug\` varchar(255) NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_bc0c27d77ee64f0a097a5c269b\` ON \`users\` (\`slug\`)`);
        await queryRunner.query(`DROP INDEX \`IDX_users_username\` ON \`users\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`username\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`username\` varchar(255) NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\` (\`username\`)`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`lastName\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`lastName\` varchar(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`firstName\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`firstName\` varchar(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP COLUMN \`authorId\``);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD \`authorId\` varchar(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP COLUMN \`category\``);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD \`category\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP COLUMN \`price\``);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD \`price\` int NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` DROP COLUMN \`description\``);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD \`description\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD CONSTRAINT \`FK_c5a322ad12a7bf95460c958e80e\` FOREIGN KEY (\`authorId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`pictures\` DROP COLUMN \`postId\``);
        await queryRunner.query(`ALTER TABLE \`pictures\` ADD \`postId\` varchar(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`pictures\` DROP COLUMN \`url\``);
        await queryRunner.query(`ALTER TABLE \`pictures\` ADD \`url\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`pictures\` ADD CONSTRAINT \`FK_3268c0e6819a88408693eb2963c\` FOREIGN KEY (\`postId\`) REFERENCES \`posts\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`resetCodeExpiry\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`resetCode\``);
    }

}
