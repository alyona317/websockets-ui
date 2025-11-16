import * as fs from "fs";
import * as path from "path";
import * as http from "http";
import { WebSocketServer } from "ws";
import {
  registerPlayer,
  getPlayerByName,
  playersDB,
  getPlayerByWS,
} from "../auth.js";
import {
  createRoom,
  addUserToRoom,
  roomsDB,
  getAvailableRooms,
} from "../rooms.js";
import {
  createGame,
  addShipsToGame,
  processAttack,
  getWinners,
  gamesDB,
} from "../game.js";

function send(ws, type, dataObj) {
  if (ws && ws.readyState === ws.OPEN) {
    try {
      ws.send(
        JSON.stringify({
          type,
          data: JSON.stringify(dataObj),
          id: 0,
        })
      );
    } catch (error) {
      console.error("Error sending message:", error);
    }
  } else {
    console.warn("WebSocket not open, cannot send:", type);
  }
}

function broadcastToAll(type, dataObj) {
  wsServer.clients.forEach((client) => {
    if (client.readyState === client.OPEN) {
      send(client, type, dataObj);
    }
  });
}

function sendRoomUpdate() {
  const rooms = getAvailableRooms();
  const roomData = rooms.map((room) => ({
    roomId: room.roomId,
    roomUsers: room.players.map((p) => ({ name: p.name, index: p.index })),
  }));

  broadcastToAll("update_room", roomData);
}

function sendWinnersUpdate() {
  const winners = getWinners();
  broadcastToAll("update_winners", winners);
}

export const httpServer = http.createServer(function (req, res) {
  if (req.url === "/favicon.ico") {
    res.writeHead(204);
    res.end();
    return;
  }

  const __dirname = path.resolve(path.dirname(""));
  let file_path = __dirname + "/front" + req.url;

  if (req.url === "/") {
    file_path = __dirname + "/front/index.html";
  }

  fs.access(file_path, fs.constants.F_OK, (err) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("File not found");
      return;
    }

    let contentType = "text/html";
    if (file_path.endsWith(".css")) contentType = "text/css";
    if (file_path.endsWith(".js")) contentType = "application/javascript";
    if (file_path.endsWith(".png")) contentType = "image/png";
    if (file_path.endsWith(".jpg") || file_path.endsWith(".jpeg"))
      contentType = "image/jpeg";

    fs.readFile(file_path, function (err, data) {
      if (err) {
        res.writeHead(500);
        res.end("Server error");
        return;
      }
      res.writeHead(200, { "Content-Type": contentType });
      res.end(data);
    });
  });
});

export const wsServer = new WebSocketServer({
  server: httpServer,
  clientTracking: true,
});

wsServer.on("connection", function connection(ws) {
  console.log("🔌 New connection WebSocket");

  let currentPlayer = null;

  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
  });

  ws.on("close", (code, reason) => {
    console.log("WebSocket closed:", code, reason);
    if (currentPlayer) {
      console.log("Player disconnected:", currentPlayer.name);
    }
  });

  sendRoomUpdate();
  sendWinnersUpdate();

  ws.on("message", (data) => {
    let msg;
    try {
      msg = JSON.parse(data.toString());
      console.log("Received message:", msg.type);
    } catch (e) {
      console.error("Invalid JSON", e);
      return;
    }

    let msgData = msg.data;
    if (typeof msg.data === "string" && msg.data.trim() !== "") {
      try {
        msgData = JSON.parse(msg.data);
      } catch (e) {
        console.log("Data is not JSON, using as string:", msg.data);
      }
    }

    if (msg.type === "reg") {
      const { name, password } = msgData;

      const regResult = registerPlayer(name, password, ws);

      if (regResult.error) {
        send(ws, "reg", {
          name,
          index: regResult.index,
          error: true,
          errorText: regResult.errorText,
        });
        return;
      }

      currentPlayer = getPlayerByWS(ws);

      send(ws, "reg", {
        name,
        index: regResult.index,
        error: false,
        errorText: "",
      });

      sendRoomUpdate();
      sendWinnersUpdate();
    } else if (msg.type === "create_room") {
      if (!currentPlayer) {
        send(ws, "error", { message: "Player not registered" });
        return;
      }

      const room = createRoom(currentPlayer);
      console.log("Room created:", room.roomId, "by", currentPlayer.name);

      sendRoomUpdate();
      sendWinnersUpdate();
    } else if (msg.type === "add_user_to_room") {
      const { indexRoom } = msgData;

      if (!currentPlayer) {
        send(ws, "error", { message: "Player not registered" });
        return;
      }

      const room = addUserToRoom(indexRoom, currentPlayer);
      if (!room) {
        send(ws, "error", { message: "Room not found or full" });
        return;
      }

      console.log("User added to room:", currentPlayer.name, "->", room.roomId);

      if (room.players.length === 2) {
        const game = createGame(room);
        console.log("Game created:", game.gameId);

        room.players.forEach((player) => {
          send(player.ws, "create_game", {
            idGame: game.gameId,
            idPlayer: player.index,
          });
        });
      }

      sendRoomUpdate();
      sendWinnersUpdate();
    } else if (msg.type === "add_ships") {
      const { gameId, ships, indexPlayer } = msgData;

      if (!currentPlayer) {
        send(ws, "error", { message: "Player not registered" });
        return;
      }

      console.log("Adding ships for player:", currentPlayer.name);
      const game = addShipsToGame(gameId, indexPlayer, ships);
      if (!game) {
        send(ws, "error", { message: "Game not found" });
        return;
      }

      console.log("Ships added for player:", currentPlayer.name);

      if (game.status === "playing") {
        console.log("Starting game:", game.gameId);
        game.players.forEach((player) => {
          send(player.ws, "start_game", {});
          send(player.ws, "turn", { currentPlayer: game.currentTurn });
        });
      }
    } else if (msg.type === "attack") {
      const { gameId, x, y, indexPlayer } = msgData;

      if (!currentPlayer) {
        send(ws, "error", { message: "Player not registered" });
        return;
      }

      console.log("Attack from:", currentPlayer.name, "at", x, y);
      const attackResult = processAttack(gameId, indexPlayer, x, y);
      if (attackResult.error) {
        send(ws, "error", { message: attackResult.error });
        return;
      }

      const game = gamesDB.get(gameId);
      if (!game) {
        send(ws, "error", { message: "Game not found" });
        return;
      }

      console.log("Attack result:", attackResult.result);

      game.players.forEach((player) => {
        send(player.ws, "attack", {
          position: { x, y },
          currentPlayer: indexPlayer,
          status: attackResult.result,
        });

        if (attackResult.gameFinished) {
          send(player.ws, "finish", {
            winPlayer: attackResult.winner,
          });
        } else {
          send(player.ws, "turn", {
            currentPlayer: attackResult.nextTurn,
          });
        }
      });

      if (attackResult.gameFinished) {
        console.log("Game finished, winner:", attackResult.winner);
        sendWinnersUpdate();
      }
    } else {
      console.log("Unknown message type:", msg.type);
    }
  });

  send(ws, "hello", "connected");
});

