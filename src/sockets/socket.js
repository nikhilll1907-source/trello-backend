import { WebSocketServer } from "ws";
import { handleConnection } from "./handlers/connection.handler.js";

function setupWebSocket(server) {
  const wss = new WebSocketServer({ server });

  wss.on("connection", (socket) => {
    handleConnection(socket);
  });

  return wss;
}

export default setupWebSocket;