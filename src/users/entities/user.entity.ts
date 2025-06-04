import {
  Entity,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
  PrimaryGeneratedColumn,
  BeforeUpdate,
} from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Post } from '../../post/entities/post.entity';
import { OneToMany } from 'typeorm/decorator/relations/OneToMany';
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, nullable: true })
  email: string;

  @Column({ nullable: false })
  firstName: string;

  @Column({ nullable: false })
  lastName: string;

  @Column({ nullable: false })
  password: string;

  @Column({ default: true, nullable: true })
  isActive: boolean;

  @Column({ default: false, nullable: true })
  isAdmin: boolean;

  @Column({ default: false })
  isApproved: boolean;

  @Column({ default: false, nullable: true })
  isBlocked: boolean;

  @Column({ default: false, nullable: true })
  isDeleted: boolean;

  @Column({ unique: true, nullable: false })
  username: string;

  @Column({ unique: true, nullable: false })
  slug: string;

  @Column({ nullable: false })
  phoneNumber: string;

  @Column({ nullable: true })
  profileImage: string;

  @Column({ nullable: true })
  jti: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Post, (post) => post.author)
  posts: Post[];

  @BeforeInsert()
  @BeforeUpdate()
  async prepareUserData(): Promise<void> {
    // Lowercase email
    if (this.email) {
      this.email = this.email.toLowerCase();
    }

    // Generate username if missing
    if (!this.username) {
      this.username = this.generateUniqueUsername();
    }

    // Generate slug from username
    if (this.username) {
      this.slug = User.slugify(this.username);
    }

    // Hash password if it's new or changed (not already hashed)
    if (this.password && !this.password.startsWith('$2a$')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
  }

  /**
   * Generate a unique-looking username based on firstName, lastName and a random string
   */
  generateUniqueUsername(): string {
    const first = this.firstName
      ? this.firstName.toLowerCase().replace(/\s+/g, '')
      : 'user';
    const last = this.lastName
      ? this.lastName.toLowerCase().replace(/\s+/g, '')
      : '';
    const random = Math.random().toString(36).substring(2, 6);
    return `${first}${last}${random}`;
  }

  /**
   * Convert text to URL-friendly slug
   */
  static slugify(text: string): string {
    return text
      ?.toString()
      .toLowerCase()
      .replace(/\s+/g, '-') // Replace spaces with -
      .replace(/[^\w\-]+/g, '') // Remove non-word chars
      .replace(/\-\-+/g, '-') // Replace multiple - with single -
      .replace(/^-+/, '') // Trim - from start
      .replace(/-+$/, ''); // Trim - from end
  }
}
