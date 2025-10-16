export class ProfileDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  username: string;
  profileImage: string;
  posts: {
    id: string;
    title: string;
    content: string;
    images: string[]; // or full image objects
  }[];
}