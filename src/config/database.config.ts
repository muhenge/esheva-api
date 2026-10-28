import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from 'dotenv';

// Load environment variables for TypeORM CLI
config();

const isProduction = process.env.NODE_ENV === 'production';

// This function is used by NestJS
const getDatabaseConfig = (
  configService?: ConfigService,
): TypeOrmModuleOptions => {
  const getEnv = (key: string, defaultValue?: any) => {
    return configService
      ? configService.get(key, defaultValue)
      : process.env[key] || defaultValue;
  };

  const useSSL = getEnv('DB_SSL', 'false') === 'true';
  const databaseUrl = getEnv('DATABASE_URL');

  return {
    type: 'postgres',
    ...(databaseUrl
      ? { url: databaseUrl }
      : {
          host: getEnv('DB_HOST', 'localhost'),
          port: parseInt(getEnv('DB_PORT', '5432'), 10),
          username: getEnv('DB_USERNAME'),
          password: getEnv('DB_PASSWORD'),
          database: getEnv('DB_NAME'),
        }),
    entities: [__dirname + '/../**/*.entity{.js,.ts}'],
    migrations: [__dirname + '/../migrations/*{.js,.ts}'],
    synchronize: false,
    migrationsRun: getEnv('RUN_MIGRATIONS', 'true') === 'true',
    logging: !isProduction,
    ssl: useSSL ? { rejectUnauthorized: false } : false,
    extra: {
      max: 10,
      connectionTimeoutMillis: 30000,
      idleTimeoutMillis: 60000,
      query_timeout: 30000,
      statement_timeout: 30000,
      ...(useSSL ? { ssl: { rejectUnauthorized: false } } : {}),
    },
  };
};

// Export for NestJS
const databaseConfig = (configService: ConfigService) => ({
  ...getDatabaseConfig(configService),
  autoLoadEntities: true,
  synchronize: process.env.NODE_ENV === 'development',
  retryAttempts: 10,
  retryDelay: 3000,
});

// Export for TypeORM CLI
export const AppDataSource = new DataSource({
  ...(getDatabaseConfig() as DataSourceOptions),
});

export { databaseConfig, getDatabaseConfig };
