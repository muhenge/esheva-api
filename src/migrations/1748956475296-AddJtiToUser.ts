import { MigrationInterface, QueryRunner } from "typeorm";

export class AddJtiToUser1748956475296 implements MigrationInterface {
    name = 'AddJtiToUser1748956475296'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`jti\` varchar(255) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`jti\``);
    }

}
