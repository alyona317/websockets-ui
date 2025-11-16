import { v4 as uuidv4 } from "uuid";

export const gamesDB = new Map(); 
export const winnersDB = new Map(); 

export function createGame(room) {
  const gameId = uuidv4();
  const game = {
    gameId,
    players: room.players,
    boards: new Map(), 
    currentTurn: room.players[0].index,
    status: "placing", 
    winner: null,
  };


  room.players.forEach((player) => {
    game.boards.set(player.index, {
      ships: [],
      attacks: [],
    });
  });

  gamesDB.set(gameId, game);
  return game;
}

export function getGameById(gameId) {
  return gamesDB.get(gameId);
}

export function addShipsToGame(gameId, playerIndex, ships) {
  const game = gamesDB.get(gameId);
  if (!game) return null;

  const board = game.boards.get(playerIndex);
  if (board) {
    board.ships = ships;
  }

  const allPlayersReady = game.players.every((player) => {
    const playerBoard = game.boards.get(player.index);
    return playerBoard && playerBoard.ships.length > 0;
  });

  if (allPlayersReady) {
    game.status = "playing";
    game.currentTurn = game.players[0].index; 
  }

  return game;
}

export function processAttack(gameId, attackingPlayerIndex, x, y) {
  const game = gamesDB.get(gameId);
  if (!game || game.status !== "playing") return null;


  if (game.currentTurn !== attackingPlayerIndex) {
    return { error: "Not your turn" };
  }


  const defendingPlayer = game.players.find(
    (p) => p.index !== attackingPlayerIndex
  );
  const defendingBoard = game.boards.get(defendingPlayer.index);


  const existingAttack = defendingBoard.attacks.find(
    (a) => a.x === x && a.y === y
  );
  if (existingAttack) {
    return { error: "Already attacked this cell" };
  }

  let result = "miss";
  let shipKilled = false;

  for (const ship of defendingBoard.ships) {
    for (const position of ship.position) {
      if (position.x === x && position.y === y) {
        result = "hit";

        const shipHits =
          defendingBoard.attacks.filter((a) =>
            ship.position.some(
              (p) => p.x === a.x && p.y === a.y && a.result === "hit"
            )
          ).length + 1;

        if (shipHits === ship.position.length) {
          result = "killed";
          shipKilled = true;
        }
        break;
      }
    }
    if (result !== "miss") break;
  }

  defendingBoard.attacks.push({ x, y, result });

  const allShipsKilled = defendingBoard.ships.every((ship) =>
    ship.position.every((position) =>
      defendingBoard.attacts.some(
        (attack) =>
          attack.x === position.x &&
          attack.y === position.y &&
          attack.result === "hit"
      )
    )
  );

  if (allShipsKilled) {
    game.status = "finished";
    game.winner = attackingPlayerIndex;
    updateWinners(attackingPlayerIndex);
  } else if (result === "miss") {
    game.currentTurn = defendingPlayer.index;
  }


  return {
    result,
    shipKilled,
    nextTurn: game.currentTurn,
    gameFinished: game.status === "finished",
    winner: game.winner,
  };
}

export function updateWinners(winnerIndex) {
  const player = Array.from(require("./auth.js").playersDB.values()).find(
    (p) => p.index === winnerIndex
  );

  if (player) {
    const currentWins = winnersDB.get(player.name) || 0;
    winnersDB.set(player.name, currentWins + 1);
  }
}

export function getWinners() {
  return Array.from(winnersDB.entries())
    .map(([name, wins]) => ({
      name,
      wins,
    }))
    .sort((a, b) => b.wins - a.wins);
}
