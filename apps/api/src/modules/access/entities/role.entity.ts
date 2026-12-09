import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Role definition stored in `core.roles` (e.g. `admin`, `guru`, `wali_kelas`).
 */
@Entity({ schema: 'core', name: 'roles' })
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'code', type: 'text', unique: true })
  code!: string;

  @Column({ name: 'name', type: 'text' })
  name!: string;
}
