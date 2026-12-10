import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Master subject catalog in `academic.subjects`.
 * Teachers only enter scores and KKM against these master subjects.
 */
@Entity({ schema: 'academic', name: 'subjects' })
export class Subject {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'code', type: 'text' })
  code!: string;

  @Column({ name: 'name', type: 'text' })
  name!: string;

  @Column({ name: 'level_code', type: 'text' })
  levelCode!: string;
}
