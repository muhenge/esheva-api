// src/post/entities/post.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Picture } from './picture.entity';

export enum PostStatus {
  AVAILABLE = 'AVAILABLE',
  SOLD_OUT = 'SOLD_OUT',
  ARCHIVED = 'ARCHIVED',
}

export enum Condition {
  NEW = 'NEW',
  LIKE_NEW = 'LIKE_NEW',
  GOOD = 'GOOD',
  FAIR = 'FAIR',
}

export enum Size {
  XS = 'XS',
  S = 'S',
  M = 'M',
  L = 'L',
  XL = 'XL',
  XXL = 'XXL',
  ONE_SIZE = 'ONE_SIZE',
}

export enum Color {
  BLACK = 'BLACK',
  WHITE = 'WHITE',
  RED = 'RED',
  BLUE = 'BLUE',
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
  ORANGE = 'ORANGE',
  PURPLE = 'PURPLE',
  PINK = 'PINK',
  BROWN = 'BROWN',
  GRAY = 'GRAY',
  BEIGE = 'BEIGE',
  NAVY = 'NAVY',
  GOLD = 'GOLD',
  SILVER = 'SILVER',
  MULTICOLOR = 'MULTICOLOR',
  OTHER = 'OTHER',
}

@Entity('posts')
export class PostEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: false })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false })
  price: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  location: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  category: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  brand: string;

  @Column({ type: 'enum', enum: Size, enumName: 'size_enum', nullable: true })
  size: Size;

  @Column({ type: 'varchar', length: 50, nullable: true })
  numericSize: string;

  @Column({ type: 'enum', enum: Condition, enumName: 'condition_enum', nullable: true })
  condition: Condition;

  @Column({ type: 'enum', enum: Color, enumName: 'color_enum', nullable: true })
  color: Color;

  @Column({ type: 'varchar', length: 100, nullable: true })
  fabric: string;

  @Column('simple-array', { nullable: true })
  styleTags: string[];

  @ManyToOne(() => User, (user) => user.posts, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'authorId' })
  author: User;

  @Column({ type: 'uuid' })
  authorId: string;

  @OneToMany(() => Picture, (picture) => picture.post, {
    cascade: true,
  })
  pictures: Picture[];

  @Column({ type: 'integer', default: 0 })
  views: number;

  @Column({ type: 'integer', default: 0 })
  likes: number;

  @Column({
    type: 'enum',
    enum: PostStatus,
    enumName: 'post_status_enum',
    default: PostStatus.AVAILABLE,
  })
  status: PostStatus;

  @Column({ type: 'timestamp with time zone', nullable: true })
  soldOutAt?: Date;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}