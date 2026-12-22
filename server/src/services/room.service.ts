import * as roomModel from '../models/room.model';
import { AppError } from '../utils/errors';

export async function listRooms(filters: { status?: string; q?: string }) {
  return roomModel.listRooms(filters);
}

export async function getRoomById(id: number) {
  const room = await roomModel.getRoomById(id);
  if (!room) {
    throw new AppError('Không tìm thấy phòng trọ', 404, 'ROOM_NOT_FOUND');
  }
  return room;
}

export async function createRoom(input: {
  roomCode: string;
  areaM2: number;
  basePrice: number;
  maxOccupants: number;
  status: string;
  description: string;
}) {
  return roomModel.createRoom(input);
}

export async function updateRoom(
  id: number,
  input: Partial<{
    roomCode: string;
    areaM2: number;
    basePrice: number;
    maxOccupants: number;
    status: string;
    description: string;
  }>
) {
  const existing = await roomModel.getRoomById(id);
  if (!existing) {
    throw new AppError('Không tìm thấy phòng trọ', 404, 'ROOM_NOT_FOUND');
  }
  if (
    input.maxOccupants !== undefined &&
    input.maxOccupants < existing.current_occupants
  ) {
    throw new AppError(
      `Sức chứa tối đa không thể nhỏ hơn số người đang ở hiện tại (${existing.current_occupants})`,
      400,
      'R2_CAPACITY_VIOLATION'
    );
  }
  return roomModel.updateRoom(id, input);
}

export async function deleteRoom(id: number) {
  const existing = await roomModel.getRoomById(id);
  if (!existing) {
    throw new AppError('Không tìm thấy phòng trọ', 404, 'ROOM_NOT_FOUND');
  }
  if (existing.active_contract_id) {
    throw new AppError('Không thể xóa phòng đang có hợp đồng hiệu lực', 400, 'ROOM_IN_USE');
  }
  await roomModel.deleteRoom(id);
}
