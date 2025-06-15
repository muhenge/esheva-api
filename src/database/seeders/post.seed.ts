// import { DataSource } from 'typeorm';
// import { PostEntity } from '../../post/entities/post.entity';
// import { Picture } from '../../post/entities/picture.entity';

// export async function seedPosts(dataSource: DataSource): Promise<void> {
//   const postRepository = dataSource.getRepository(Post);
//   const pictureRepository = dataSource.getRepository(Picture);

//   // Check if posts already exist
//   const existingPosts = await postRepository.count();
//   if (existingPosts > 0) {
//     console.log('Posts already seeded');
//     return;
//   }

//   const authorId = 'fa127d68-60b7-4e24-b8d4-e76fc18596f9';

//   const postsData = [
//     {
//       title: 'Beautiful Sunset',
//       description: 'Captured this amazing sunset at the beach yesterday',
//       authorId,
//       pictures: [
//         { url: 'https://example.com/sunset1.jpg', order: 0 },
//         { url: 'https://example.com/sunset2.jpg', order: 1 },
//       ],
//     },
//     {
//       title: 'Mountain Hike',
//       description: 'My recent adventure in the mountains',
//       authorId,
//       pictures: [
//         { url: 'https://example.com/mountain1.jpg', order: 0 },
//         { url: 'https://example.com/mountain2.jpg', order: 1 },
//         { url: 'https://example.com/mountain3.jpg', order: 2 },
//       ],
//     },
//     {
//       title: 'City Life',
//       description: 'Urban photography collection',
//       authorId,
//       pictures: [{ url: 'https://example.com/city1.jpg', order: 0 }],
//     },
//   ];

//   for (const postData of postsData) {
//     const post = new Post();
//     post.title = postData.title;
//     post.description = postData.description;
//     post.authorId = postData.authorId;

//     // Save the post first to get an ID
//     await postRepository.save(post);

//     // Create and save pictures
//     for (const pictureData of postData.pictures) {
//       const picture = new Picture();
//       picture.url = pictureData.url;
//       //picture.order = pictureData.order;
//       picture.post = post;
//       await pictureRepository.save(picture);
//     }
//   }

//   console.log('Seeded posts successfully');
// }
