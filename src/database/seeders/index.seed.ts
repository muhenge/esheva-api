import { DataSource } from 'typeorm';
import { seedUsers } from './user.seed';
import { seedPosts } from './post.seed';

export async function runSeeds(dataSource: DataSource) {
  try {
    const users = await seedUsers(dataSource);
    await seedPosts(dataSource, users);
    console.log('All seeds completed successfully');
  } catch (error) {
    console.error('Error running seeds:', error);
  }
}
