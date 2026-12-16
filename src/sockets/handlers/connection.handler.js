import { authenticateSocket } from "../socketAuth.js";
import { sendJson } from "../socketUtils.js";
import { leaveBoardRoom } from "../rooms/boardRooms.js";
import { handleJoinBoard, handleLeaveBoard } from "./board.handler.js";
import { handleSendMessage } from "./message.handler.js";

export const handleConnection = (socket) => {
  const state = {
    user: null,
    authenticated: false,
    currentBoardId: null,
  };

  socket.on("message", async (data) => {
    let payload;

    try {
      payload = JSON.parse(data.toString());
    } catch {
      sendJson(socket, { type: "ERROR", message: "Invalid message" });
      return;
    }

    if (!payload || typeof payload !== "object") {
      sendJson(socket, { type: "ERROR", message: "Invalid message" });
      return;
    }

    if (payload.type === "AUTH") {
      if (state.authenticated) {
        sendJson(socket, {
          type: "AUTH_ERROR",
          message: "Socket is already authenticated",
        });
        return;
      }

      const user = await authenticateSocket(socket, payload.token);
      if (!user) return;

      state.user = user;
      state.authenticated = true;
      sendJson(socket, {
        type: "AUTH_SUCCESS",
        user: {
          id: user._id.toString(),
          name: user.name,
        },
      });
      return;
    }

    if (!state.authenticated) {
      sendJson(socket, {
        type: "ERROR",
        message: "WebSocket authentication required",
      });
      return;
    }

    switch (payload.type) {
      case "JOIN_BOARD":
        await handleJoinBoard(socket, state, payload.boardId);
        break;
      case "LEAVE_BOARD":
        handleLeaveBoard(socket, state, payload.boardId);
        break;
      case "SEND_MESSAGE":
        await handleSendMessage(socket, state, payload);
        break;
      default:
        sendJson(socket, {
          type: "ERROR",
          message: "Unknown event type",
        });
    }
  });

  socket.on("close", () => {
    if (!state.currentBoardId || !state.user) return;

    leaveBoardRoom(state.currentBoardId, socket, state.user);
  });
};
