import { DataSource } from 'typeorm';
import { PostEntity, PostStatus, Condition, Size, Color } from '../../post/entities/post.entity';
import { Picture } from '../../post/entities/picture.entity';
import { User } from '../../users/entities/user.entity';
import { faker } from '@faker-js/faker';

export async function seedPosts(dataSource: DataSource, users: User[]): Promise<void> {
  const postRepository = dataSource.getRepository(PostEntity);
  const pictureRepository = dataSource.getRepository(Picture);

  if (users.length === 0) {
    console.log('No users available to seed posts');
    return;
  }

  const posts: PostEntity[] = [];
  const sizes = Object.values(Size);
  const conditions = Object.values(Condition);
  const colors = Object.values(Color);
  const categories = ['Electronics', 'Clothing', 'Furniture', 'Books', 'Sports', 'Toys', 'Automotive', 'Beauty'];

  // Check if posts already exist
  const existingPosts = await postRepository.count();
  if (existingPosts === 0) {
    for (let i = 0; i < 20; i++) {
      const post = new PostEntity();
      post.title = faker.commerce.productName();
      post.description = faker.commerce.productDescription();
      post.price = parseFloat(faker.commerce.price({ min: 1000, max: 500000, dec: 0 }));
      post.location = faker.location.city() + ', ' + faker.location.country();
      post.category = faker.helpers.arrayElement(categories);
      post.brand = faker.company.name();
      post.size = faker.helpers.arrayElement(sizes);
      post.condition = faker.helpers.arrayElement(conditions);
      post.color = faker.helpers.arrayElement(colors);
      post.fabric = faker.commerce.productMaterial();
      post.status = PostStatus.AVAILABLE;
      
      // Randomly assign to a user
      const randomUser = faker.helpers.arrayElement(users);
      post.author = randomUser;
      post.authorId = randomUser.id;

      posts.push(post);
    }
  } else {
    console.log('General posts already seeded');
  }

  // Ensure 'henz shop' has posts
  const henzShop = users.find(u => u.phoneNumber === '0788630438' || u.username === 'henzshop');
  if (henzShop) {
    const henzPostsCount = await postRepository.count({ where: { authorId: henzShop.id } });
    if (henzPostsCount < 5) {
      console.log(`Adding posts for henz shop (current count: ${henzPostsCount})...`);
      for (let i = 0; i < 5 - henzPostsCount; i++) {
        const post = new PostEntity();
        post.title = faker.commerce.productName();
        post.description = faker.commerce.productDescription();
        post.price = parseFloat(faker.commerce.price({ min: 1000, max: 500000, dec: 0 }));
        post.location = faker.location.city() + ', ' + faker.location.country();
        post.category = faker.helpers.arrayElement(categories);
        post.brand = faker.company.name();
        post.size = faker.helpers.arrayElement(sizes);
        post.condition = faker.helpers.arrayElement(conditions);
        post.color = faker.helpers.arrayElement(colors);
        post.fabric = faker.commerce.productMaterial();
        post.status = PostStatus.AVAILABLE;
        
        post.author = henzShop;
        post.authorId = henzShop.id;

        posts.push(post);
      }
    } else {
      console.log('henz shop already has posts.');
    }
  }

  if (posts.length === 0) {
    return;
  }

  const savedPosts = await postRepository.save(posts);

  // Generate pictures for the posts
  const pictures: Picture[] = [];
  for (const post of savedPosts) {
    // Generate 1 to 3 pictures per post
    const numPictures = faker.number.int({ min: 1, max: 3 });
    for (let j = 0; j < numPictures; j++) {
      const picture = new Picture();
      picture.url = faker.image.urlLoremFlickr({ category: 'product' });
      picture.post = post;
      picture.postId = post.id;
      pictures.push(picture);
    }
  }

  await pictureRepository.save(pictures);

  console.log(`Seeded ${savedPosts.length} posts successfully`);
}
