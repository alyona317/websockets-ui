import WebSocket from "ws";

export type WS = WebSocket;


export interface Player {
  name: string;
  password: string;
  index: string | number; 
  ws: WS | null;
}

export interface Winner {
  name: string;
  wins: number;
}


// Room
export interface RoomUser {
  name: string;
  index: string | number;
}

export interface Room {
  roomId: string | number;
  roomUsers: RoomUser[];
}


// Ships

export interface ShipPosition {
  x: number;
  y: number;
}

export type ShipType = "small" | "medium" | "large" | "huge";

export interface Ship {
  position: ShipPosition;
  direction: boolean;
  length: number;
  type: ShipType;
}

// CLIENT MESSAGES

export interface RegMessage {
  type: "reg";
  data: { name: string; password: string };
  id: 0;
}

export interface CreateRoomMessage {
  type: "create_room";
  data: "";
  id: 0;
}

export interface AddUserToRoomMessage {
  type: "add_user_to_room";
  data: { indexRoom: string | number };
  id: 0;
}

export interface AddShipsMessage {
  type: "add_ships";
  data: {
    gameId: string | number;
    ships: Ship[];
    indexPlayer: string | number;
  };
  id: 0;
}

export interface AttackMessage {
  type: "attack";
  data: {
    gameId: string | number;
    x: number;
    y: number;
    indexPlayer: string | number;
  };
  id: 0;
}

export interface RandomAttackMessage {
  type: "randomAttack";
  data: {
    gameId: string | number;
    indexPlayer: string | number;
  };
  id: 0;
}

// SERVER MESSAGES

export interface RegResponse {
  type: "reg";
  data: {
    name: string;
    index: string | number;
    error: boolean;
    errorText: string;
  };
  id: 0;
}

export interface UpdateWinnersResponse {
  type: "update_winners";
  data: Winner[];
  id: 0;
}

export interface UpdateRoomResponse {
  type: "update_room";
  data: Room[];
  id: 0;
}

export interface CreateGameResponse {
  type: "create_game";
  data: {
    idGame: string | number;
    idPlayer: string | number;
  };
  id: 0;
}

export interface StartGameResponse {
  type: "start_game";
  data: {
    ships: Ship[];
    currentPlayerIndex: string | number;
  };
  id: 0;
}

export interface AttackResponse {
  type: "attack";
  data: {
    position: ShipPosition;
    currentPlayer: string | number;
    status: "miss" | "shot" | "killed";
  };
  id: 0;
}

export interface TurnResponse {
  type: "turn";
  data: { currentPlayer: string | number };
  id: 0;
}

export interface FinishResponse {
  type: "finish";
  data: { winPlayer: string | number };
  id: 0;
}


export interface HelloMessage {
  type: "hello";
  data: string;
  id: 0;
}


export type ClientMessage =
  | RegMessage
  | CreateRoomMessage
  | AddUserToRoomMessage
  | AddShipsMessage
  | AttackMessage
  | RandomAttackMessage;

export type ServerMessage =
  | RegResponse
  | UpdateWinnersResponse
  | UpdateRoomResponse
  | CreateGameResponse
  | StartGameResponse
  | AttackResponse
  | TurnResponse
  | FinishResponse
  | HelloMessage;
