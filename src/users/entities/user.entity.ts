// src/users/entities/user.entity.ts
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

export enum AccountType {
  INDIVIDUAL = 'INDIVIDUAL',
  SHOP = 'SHOP',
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

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  password: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isAdmin: boolean;

  @Column({ type: 'boolean', default: false })
  isApproved: boolean;

  @Column({ type: 'boolean', default: false })
  isBlocked: boolean;

  @Column({ type: 'boolean', default: false })
  isDeleted: boolean;

  @Column({ type: 'timestamp with time zone', nullable: true })
  deletedAt: Date;

  @Column({ type: 'varchar', length: 50, nullable: true })
  deletedReason: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  username: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  slug: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phoneNumber: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  oauthProvider: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  oauthId: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  profileImage: string;

  // Account type fields
  @Column({
    type: 'enum',
    enum: AccountType,
    enumName: 'account_type_enum',
    default: AccountType.INDIVIDUAL,
  })
  accountType: AccountType;

  // Shop/Business information (for SHOP account type)
  @Column({ type: 'varchar', length: 255, nullable: true })
  shopName: string;

  @Column({ type: 'text', nullable: true })
  shopDescription: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  shopAddress: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  shopPhone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  shopEmail: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  shopLogo: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  businessLicense: string;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  refreshToken: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true, select: false })
  resetCode: string;

  @Column({ type: 'timestamp with time zone', nullable: true })
  resetCodeExpiry: Date;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;

  @OneToMany(() => PostEntity, (post) => post.author, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  posts: PostEntity[];

  @Column({
    type: 'enum',
    enum: UserRole,
    enumName: 'user_role_enum', // Add enum name for PostgreSQL
    default: UserRole.SELLER,
  })
  role: UserRole;

  @BeforeInsert()
  @BeforeUpdate()
  async prepareUserData(): Promise<void> {
    if (this.email) {
      this.email = this.email.toLowerCase().trim();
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

  static slugify(text: string): string {
    return text
      ?.toString()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '');
  }
}
