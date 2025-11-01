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
import { PostEntity } from '../../post/entities/post.entity';

export enum UserRole {
  SELLER = 'SELLER',
  VISITOR = 'VISITOR',
}

@Entity('users')
@Index('IDX_users_email', ['email'], { unique: true })
@Index('IDX_users_username', ['username'], { unique: true })
@Index('IDX_users_slug', ['slug'], { unique: true })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  firstName: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  lastName: string;

  @Column({ type: 'varchar', length: 255, nullable: false, select: false })
  password: string;

  @Column({ type: 'boolean', default: true, nullable: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false, nullable: true })
  isAdmin: boolean;

  @Column({ type: 'boolean', default: false })
  isApproved: boolean;

  @Column({ type: 'boolean', default: false, nullable: true })
  isBlocked: boolean;

  @Column({ type: 'boolean', default: false, nullable: true })
  isDeleted: boolean;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  username: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  slug: string;

  @Column({ type: 'varchar', length: 20, nullable: false })
  phoneNumber: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  profileImage: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  refreshToken: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  resetCode: string;

  @Column({ type: 'datetime', nullable: true })
  resetCodeExpiry: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => PostEntity, (post) => post.author, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  posts: PostEntity[];

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.SELLER,
  })
  role: UserRole;

  @BeforeInsert()
  @BeforeUpdate()
  async prepareUserData(): Promise<void> {
    // Lowercase email
    if (this.email) {
      this.email = this.email.toLowerCase();
    }

    if (!this.username) {
      this.username = this.generateUniqueUsername();
    }

    if (this.username) {
      this.slug = User.slugify(this.username);
    }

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
