import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';
import {WebSocketServer} from "ws";
import { connected } from 'process';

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
});
export const wsServer = new WebSocketServer({ server: httpServer});

wsServer.on("connection", function connection(ws) {
    console.log("🔌 New connection WebSocket");
    ws.on("error", console.error);

  ws.on("message", function message(data) {
    console.log("received: %s", data.toString());
  });

  ws.send(JSON.stringify({ type: "Hello! Message From Server!!", data: "connected" }));
});

// httpServer.listen(8181, () =>
//   console.log("Server and WebSocket на http://localhost:8181")
// );