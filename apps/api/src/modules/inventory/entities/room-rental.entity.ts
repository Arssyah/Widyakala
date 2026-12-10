import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InventoryRoom } from './inventory-room.entity.js';

export type RoomRentalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

@Entity({ schema: 'inventory', name: 'room_rentals' })
export class RoomRental {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'room_id', type: 'uuid' })
  roomId!: string;

  @Column({ name: 'event_name', type: 'text' })
  eventName!: string;

  @Column({ name: 'renter_name', type: 'text' })
  renterName!: string;

  @Column({ name: 'renter_contact', type: 'text', nullable: true })
  renterContact!: string | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({ name: 'ends_at', type: 'timestamptz' })
  endsAt!: Date;

  @Column({ name: 'status', type: 'text', default: 'pending' })
  status!: RoomRentalStatus;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy!: string | null;

  @Column({ name: 'decided_by', type: 'uuid', nullable: true })
  decidedBy!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => InventoryRoom, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'room_id' })
  room!: InventoryRoom;
}
