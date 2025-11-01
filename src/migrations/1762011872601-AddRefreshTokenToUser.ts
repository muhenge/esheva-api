import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRefreshTokenToUser1762011872601 implements MigrationInterface {
    name = 'AddRefreshTokenToUser1762011872601'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` CHANGE \`jti\` \`refreshToken\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`refreshToken\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`refreshToken\` varchar(255) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`refreshToken\``);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`refreshToken\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` CHANGE \`refreshToken\` \`jti\` varchar(255) NULL`);
    }

}
