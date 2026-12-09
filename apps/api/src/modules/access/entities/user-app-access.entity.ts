import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { AppItem } from './app.entity.js';

/**
 * Per-user explicit allow/deny override in `core.user_app_access`.
 */
@Entity({ schema: 'core', name: 'user_app_access' })
export class UserAppAccess {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @PrimaryColumn({ name: 'app_id', type: 'uuid' })
  appId!: string;

  @Column({ name: 'is_allowed', type: 'boolean' })
  isAllowed!: boolean;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => AppItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'app_id' })
  app!: AppItem;
}
