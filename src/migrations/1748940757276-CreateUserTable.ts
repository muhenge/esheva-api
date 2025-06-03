import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateUserTable1748940757276 implements MigrationInterface {
    name = 'CreateUserTable1748940757276'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`users\` (\`id\` varchar(36) NOT NULL, \`email\` varchar(255) NULL, \`firstName\` varchar(255) NOT NULL, \`lastName\` varchar(255) NOT NULL, \`password\` varchar(255) NOT NULL, \`isActive\` tinyint NULL DEFAULT 1, \`isAdmin\` tinyint NULL DEFAULT 0, \`isApproved\` tinyint NOT NULL DEFAULT 0, \`isBlocked\` tinyint NULL DEFAULT 0, \`isDeleted\` tinyint NULL DEFAULT 0, \`username\` varchar(255) NOT NULL, \`slug\` varchar(255) NOT NULL, \`phoneNumber\` varchar(255) NULL, \`profileImage\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`), UNIQUE INDEX \`IDX_fe0bb3f6520ee0469504521e71\` (\`username\`), UNIQUE INDEX \`IDX_bc0c27d77ee64f0a097a5c269b\` (\`slug\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_bc0c27d77ee64f0a097a5c269b\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_fe0bb3f6520ee0469504521e71\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``);
        await queryRunner.query(`DROP TABLE \`users\``);
    }

}
