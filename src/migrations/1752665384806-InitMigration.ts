import { MigrationInterface, QueryRunner } from "typeorm";

export class InitMigration1752665384806 implements MigrationInterface {
    name = 'InitMigration1752665384806'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`pictures\` (\`id\` varchar(36) NOT NULL, \`url\` varchar(255) NULL, \`postId\` varchar(255) NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`posts\` (\`id\` varchar(36) NOT NULL, \`title\` varchar(255) NULL, \`description\` varchar(255) NULL, \`price\` int NOT NULL, \`location\` varchar(255) NULL, \`category\` varchar(255) NULL, \`authorId\` varchar(255) NOT NULL, \`views\` int NOT NULL DEFAULT '0', \`status\` enum ('AVAILABLE', 'SOLD_OUT', 'ARCHIVED') NOT NULL DEFAULT 'AVAILABLE', \`soldOutAt\` timestamp NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`users\` (\`id\` varchar(36) NOT NULL, \`email\` varchar(255) NULL, \`firstName\` varchar(255) NOT NULL, \`lastName\` varchar(255) NOT NULL, \`password\` varchar(255) NOT NULL, \`isActive\` tinyint NULL DEFAULT 1, \`isAdmin\` tinyint NULL DEFAULT 0, \`isApproved\` tinyint NOT NULL DEFAULT 0, \`isBlocked\` tinyint NULL DEFAULT 0, \`isDeleted\` tinyint NULL DEFAULT 0, \`username\` varchar(255) NOT NULL, \`slug\` varchar(255) NOT NULL, \`phoneNumber\` varchar(255) NOT NULL, \`profileImage\` varchar(255) NULL, \`jti\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`role\` enum ('SELLER', 'VISITOR') NOT NULL DEFAULT 'SELLER', UNIQUE INDEX \`IDX_users_slug\` (\`slug\`), UNIQUE INDEX \`IDX_users_username\` (\`username\`), UNIQUE INDEX \`IDX_users_email\` (\`email\`), UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`), UNIQUE INDEX \`IDX_fe0bb3f6520ee0469504521e71\` (\`username\`), UNIQUE INDEX \`IDX_bc0c27d77ee64f0a097a5c269b\` (\`slug\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`pictures\` ADD CONSTRAINT \`FK_3268c0e6819a88408693eb2963c\` FOREIGN KEY (\`postId\`) REFERENCES \`posts\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`posts\` ADD CONSTRAINT \`FK_c5a322ad12a7bf95460c958e80e\` FOREIGN KEY (\`authorId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`posts\` DROP FOREIGN KEY \`FK_c5a322ad12a7bf95460c958e80e\``);
        await queryRunner.query(`ALTER TABLE \`pictures\` DROP FOREIGN KEY \`FK_3268c0e6819a88408693eb2963c\``);
        await queryRunner.query(`DROP INDEX \`IDX_bc0c27d77ee64f0a097a5c269b\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_users_email\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_users_username\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_users_slug\` ON \`users\``);
        await queryRunner.query(`DROP TABLE \`users\``);
        await queryRunner.query(`DROP TABLE \`posts\``);
        await queryRunner.query(`DROP TABLE \`pictures\``);
    }

}
