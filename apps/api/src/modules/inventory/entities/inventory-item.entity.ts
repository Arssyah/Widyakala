import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { InventoryRoom } from './inventory-room.entity.js';

export type ItemCondition = 'baik' | 'rusak_ringan' | 'rusak_berat';

@Entity({ schema: 'inventory', name: 'items' })
export class InventoryItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'code', type: 'text', unique: true })
  code!: string;

  @Column({ name: 'name', type: 'text' })
  name!: string;

  @Column({ name: 'category', type: 'text', default: 'Umum' })
  category!: string;

  @Column({ name: 'room_id', type: 'uuid', nullable: true })
  roomId!: string | null;

  @Column({ name: 'quantity', type: 'int', default: 0 })
  quantity!: number;

  @Column({ name: 'min_stock', type: 'int', default: 0 })
  minStock!: number;

  @Column({ name: 'unit', type: 'text', default: 'unit' })
  unit!: string;

  @Column({ name: 'condition', type: 'text', default: 'baik' })
  condition!: ItemCondition;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => InventoryRoom, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'room_id' })
  room!: InventoryRoom | null;
}
