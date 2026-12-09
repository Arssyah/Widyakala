import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Portal application/module registry in `core.apps`.
 * `isEnabled` reflects whether the module is active for this school installation.
 */
@Entity({ schema: 'core', name: 'apps' })
export class AppItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'code', type: 'text', unique: true })
  code!: string;

  @Column({ name: 'name', type: 'text' })
  name!: string;

  @Column({ name: 'is_enabled', type: 'boolean', default: false })
  isEnabled!: boolean;
}
