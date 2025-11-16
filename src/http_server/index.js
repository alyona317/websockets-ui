import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';
import {WebSocketServer} from "ws";
import {registerPlayer, getPlayerByName, updatePlayerWS} from "../auth.js";

export const httpServer = http.createServer(function (req, res) {
    const __dirname = path.resolve(path.dirname(''));
    const file_path = __dirname + (req.url === '/' ? '/front/index.html' : '/front' + req.url);
    fs.readFile(file_path, function (err, data) {
        if (err) {
            res.writeHead(404);
            res.end(JSON.stringify(err));
            return;
        }
        res.writeHead(200);
        res.end(data);
    });
    if (req.url === "/favicon.ico") {
      res.writeHead(204);
      return res.end();
    }
});

export const wsServer = new WebSocketServer({ server: httpServer});

wsServer.on("connection", function connection(ws) {
  console.log("🔌 New connection WebSocket");
  ws.on("error", console.error);

  ws.on("error", console.error);

  ws.on("message", (data) => {
    let msg;
    try {
      msg = JSON.parse(data.toString());
    } catch (e) {
      console.error("Invalid JSON", e);
      return;
    }
     if (msg.type === "reg") {
       const { name, password } = msg.data;

       const existingPlayer = getPlayerByName(name);
       let result;

       if (existingPlayer) {
         result = {
           name,
           index: existingPlayer.index,
           error: true,
           errorText: "Имя уже занято",
         };
       } else {
         const regResult = registerPlayer(name, password, ws);
         result = {
           name,
           index: regResult.index,
           error: regResult.error,
           errorText: regResult.errorText,
         };
       }
           const response = {
             type: "reg",
             data: JSON.stringify(result),
             id: 0,
           };
       ws.send(JSON.stringify(response));
     }
  });


  ws.send(JSON.stringify({ type: "hello", data: "connected", id: 0 }));
});

// httpServer.listen(8181, () =>
//   console.log("Server and WebSocket на http://localhost:8181")
// );