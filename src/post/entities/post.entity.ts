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

@Entity('posts')
export class PostEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false })
  price: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  location: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  category: string;

  @ManyToOne(() => User, (user) => user.posts, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'authorId' })
  author: User;

  @Column({ type: 'uuid' }) // Changed from varchar to uuid
  authorId: string;

  @OneToMany(() => Picture, (picture) => picture.post, {
    cascade: true,
  })
  pictures: Picture[];

  @Column({ type: 'integer', default: 0 })
  views: number;

  @Column({
    type: 'enum',
    enum: PostStatus,
    enumName: 'post_status_enum', // Add enum name for PostgreSQL
    default: PostStatus.AVAILABLE,
  })
  status: PostStatus;

  @Column({ type: 'timestamp with time zone', nullable: true }) // Changed to timestamp with time zone
  soldOutAt?: Date;

  @CreateDateColumn({ type: 'timestamp with time zone' }) // Added explicit type
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' }) // Added explicit type
  updatedAt: Date;
}