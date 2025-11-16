import { v4 as uuidv4 } from "uuid";

export const playersDB = new Map();

export function registerPlayer(name, password, ws) {
  const existingPlayer = getPlayerByName(name);
  if (existingPlayer) {
    existingPlayer.ws = ws;
    return { error: false, errorText: "", index: existingPlayer.index };
  }

  const index = uuidv4();
  const player = { name, password, index, ws };
  playersDB.set(index, player);

  return { error: false, errorText: "", index };
}

export function getPlayerByName(name) {
  for (const player of playersDB.values()) {
    if (player.name === name) return player;
  }
  return undefined;
}

export function getPlayerByIndex(index) {
  return playersDB.get(index);
}

export function updatePlayerWS(index, ws) {
  const player = getPlayerByIndex(index);
  if (!player) return false;
  player.ws = ws;
  return true;
}

export function getPlayerByWS(ws) {
  for (const player of playersDB.values()) {
    if (player.ws === ws) return player;
  }
  return undefined;
}
