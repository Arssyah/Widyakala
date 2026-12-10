export type ItemCondition = 'baik' | 'rusak_ringan' | 'rusak_berat';
export type ProcurementStatus = 'pending' | 'approved' | 'rejected' | 'fulfilled';
export type RoomRentalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface InventoryRoomItem {
  id: string;
  code: string;
  name: string;
  capacity: number;
  location: string | null;
  isRentable: boolean;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
}

export interface InventoryItemRecord {
  id: string;
  code: string;
  name: string;
  category: string;
  roomId: string | null;
  roomName: string | null;
  quantity: number;
  minStock: number;
  isLowStock: boolean;
  unit: string;
  condition: ItemCondition;
  notes: string | null;
  updatedAt: string;
}

export interface ProcurementItem {
  id: string;
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  reason: string | null;
  status: ProcurementStatus;
  requesterName: string | null;
  decisionNote: string | null;
  createdAt: string;
}

export interface RoomRentalItem {
  id: string;
  roomId: string;
  roomCode: string;
  roomName: string;
  eventName: string;
  renterName: string;
  renterContact: string | null;
  startsAt: string;
  endsAt: string;
  status: RoomRentalStatus;
  notes: string | null;
  createdAt: string;
}
