import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { AppItem } from './app.entity.js';
import { Role } from './role.entity.js';

/**
 * Role-level default access to portal applications in `core.role_app_access`.
 */
@Entity({ schema: 'core', name: 'role_app_access' })
export class RoleAppAccess {
  @PrimaryColumn({ name: 'role_id', type: 'uuid' })
  roleId!: string;

  @PrimaryColumn({ name: 'app_id', type: 'uuid' })
  appId!: string;

  @ManyToOne(() => Role, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role_id' })
  role!: Role;

  @ManyToOne(() => AppItem, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'app_id' })
  app!: AppItem;
}
