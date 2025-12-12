import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddOAuthFields1733245000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'oauthProvider',
        type: 'varchar',
        length: '50',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'oauthId',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );

    // Make password nullable for OAuth users
    await queryRunner.changeColumn(
      'users',
      'password',
      new TableColumn({
        name: 'password',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );

    // Make phoneNumber nullable for OAuth users
    await queryRunner.changeColumn(
      'users',
      'phoneNumber',
      new TableColumn({
        name: 'phoneNumber',
        type: 'varchar',
        length: '20',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('users', 'oauthProvider');
    await queryRunner.dropColumn('users', 'oauthId');

    await queryRunner.changeColumn(
      'users',
      'password',
      new TableColumn({
        name: 'password',
        type: 'varchar',
        length: '255',
        isNullable: false,
      }),
    );

    await queryRunner.changeColumn(
      'users',
      'phoneNumber',
      new TableColumn({
        name: 'phoneNumber',
        type: 'varchar',
        length: '20',
        isNullable: false,
      }),
    );
  }
}
