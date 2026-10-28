import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddAccountTypeFields1770627079391 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create account type enum if it does not already exist
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "public"."account_type_enum" AS ENUM ('INDIVIDUAL', 'SHOP');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Add account type column
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "accountType" "public"."account_type_enum" NOT NULL DEFAULT 'INDIVIDUAL'
    `);

    // Add shop information columns
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'shopName',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'shopDescription',
        type: 'text',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'shopAddress',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'shopPhone',
        type: 'varchar',
        length: '20',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'shopEmail',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'shopLogo',
        type: 'varchar',
        length: '500',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'businessLicense',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('users', 'businessLicense');
    await queryRunner.dropColumn('users', 'shopLogo');
    await queryRunner.dropColumn('users', 'shopEmail');
    await queryRunner.dropColumn('users', 'shopPhone');
    await queryRunner.dropColumn('users', 'shopAddress');
    await queryRunner.dropColumn('users', 'shopDescription');
    await queryRunner.dropColumn('users', 'shopName');
    await queryRunner.dropColumn('users', 'accountType');
    await queryRunner.query(`DROP TYPE "public"."account_type_enum"`);
  }
}
