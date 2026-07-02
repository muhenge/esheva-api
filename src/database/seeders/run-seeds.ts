import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { runSeeds } from './index.seed';
import { AppDataSource } from '../../config/database.config';

async function bootstrap() {
  const dataSource = AppDataSource;
  await dataSource.initialize();
  await runSeeds(dataSource);
  await dataSource.destroy();
}

bootstrap().catch(err => {
  console.error(err);
  process.exit(1);
});
