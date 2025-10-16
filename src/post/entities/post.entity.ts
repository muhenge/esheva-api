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

  @Column({ nullable: true })
  title: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'integer', nullable: false })
  price: number;

  @Column({ nullable: true })
  location: string;

  @Column({ nullable: true })
  category: string;

  @ManyToOne(() => User, (user) => user.posts, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'authorId' })
  author: User;

  @Column()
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
    default: PostStatus.AVAILABLE,
  })
  status: PostStatus;

  @Column({ type: 'timestamp', nullable: true })
  soldOutAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
