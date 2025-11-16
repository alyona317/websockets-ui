import { v4 as uuidv4 } from "uuid";

export const roomsDB = new Map(); 
export const availableRooms = new Set(); 

export function createRoom(player) {
  const roomId = uuidv4();
  const room = {
    roomId,
    players: [player],
    status: "waiting", 
  };
  roomsDB.set(roomId, room);
  availableRooms.add(roomId);
  return room;
}

export function addUserToRoom(roomId, player) {
  const room = roomsDB.get(roomId);
  if (!room) return null;

  if (!room.players.includes(player)) {
    room.players.push(player);
  }

  if (room.players.length >= 2) {
    room.status = "full";
    availableRooms.delete(roomId);
  }

  return room;
}

export function getRoomById(roomId) {
  return roomsDB.get(roomId);
}

export function getAvailableRooms() {
  return Array.from(availableRooms).map((roomId) => roomsDB.get(roomId));
}

export function removeRoom(roomId) {
  availableRooms.delete(roomId);
  return roomsDB.delete(roomId);
}
