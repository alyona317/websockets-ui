import { v4 as uuidv4 } from "uuid";


export const playersDB = new Map(); // key = player name

export function registerPlayer(
  name,
  password,
  ws
) {
  if (playersDB.has(name)) {
    return { error: true, errorText: "Имя уже занято" };
  }

  const index = uuidv4(); 
  const player= { name, password, index, ws };
  playersDB.set(name, player);

  return { error: false, errorText: "", index };
}


export function getPlayerByName(name) {
  return playersDB.get(name);
}

export function getPlayerByIndex(index )  {
  for (const player of playersDB.values()) {
    if (player.index === index) return player;
  }
  return undefined;
}


export function updatePlayerWS(index, ws){
  const player = getPlayerByIndex(index);
  if (!player) return false;
  player.ws = ws;
  return true;
}
