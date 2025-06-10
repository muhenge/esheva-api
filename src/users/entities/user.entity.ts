import {
  Entity,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
  PrimaryGeneratedColumn,
  BeforeUpdate,
  OneToMany,
  Index,
} from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Post } from '../../post/entities/post.entity';

@Entity('users')
@Index(['email']) // Add index for email lookups
@Index(['username'])
@Index(['phoneNumber'])
// Add index for username lookups
@Index(['slug']) // Add index for slug lookups
@Index(['createdAt']) // Add index for sorting by creation date
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, nullable: true })
  @Index() // Explicit index for email
  email: string;

  @Column({ nullable: false })
  firstName: string;

  @Column({ nullable: false })
  lastName: string;

  @Column({ nullable: false, select: false })
  password: string;

  @Column({ default: true, nullable: true })
  isActive: boolean;

  @Column({ default: false, nullable: true })
  isAdmin: boolean;

  @Column({ default: false })
  @Index() // Index for approval status queries
  isApproved: boolean;

  @Column({ default: false, nullable: true })
  isBlocked: boolean;

  @Column({ default: false, nullable: true })
  @Index() // Index for soft delete queries
  isDeleted: boolean;

  @Column({ unique: true, nullable: false })
  @Index() // Explicit index for username
  username: string;

  @Column({ unique: true, nullable: false })
  @Index() // Explicit index for slug
  slug: string;

  @Column({ nullable: false })
  @Index()
  phoneNumber: string;

  @Column({ nullable: true })
  profileImage: string;

  @Column({ nullable: true })
  jti: string;

  @CreateDateColumn()
  @Index() // Index for sorting by creation date
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Remove eager loading to prevent N+1 queries
  @OneToMany(() => Post, (post) => post.author, {
    cascade: true,
    onDelete: 'CASCADE',
    // Remove eager: true - load relations explicitly when needed
  })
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
      .replace(/[^\w-]+/g, '') // Remove non-word chars
      .replace(/--+/g, '-') // Replace multiple - with single -
      .replace(/^-+/, '') // Trim - from start
      .replace(/-+$/, ''); // Trim - from end
  }
}
