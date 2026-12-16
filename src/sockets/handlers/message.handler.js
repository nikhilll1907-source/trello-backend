import {
  createMessage,
  formatMessageForClient,
} from "../../usecases/message.usecase.js";
import { broadcastToBoard } from "../rooms/boardRooms.js";
import { sendJson } from "../socketUtils.js";

export const handleSendMessage = async (socket, state, payload) => {
  if (!state.authenticated || !state.user) {
    sendJson(socket, {
      type: "MESSAGE_ERROR",
      message: "WebSocket authentication required",
    });
    return;
  }

  if (!state.currentBoardId) {
    sendJson(socket, {
      type: "MESSAGE_ERROR",
      message: "You have not joined a board",
    });
    return;
  }

  try {
    const savedMessage = await createMessage({
      userId: state.user._id,
      boardId: state.currentBoardId,
      content: payload.content,
    });

    const message = formatMessageForClient(savedMessage);
    broadcastToBoard(state.currentBoardId, {
      type: "NEW_MESSAGE",
      message,
    });
  } catch (error) {
    let message = "Unable to send message";

    if (error?.statusCode === 400) {
      message = error.message;
    } else if (error?.statusCode === 403) {
      message = "You are not an active board member";
    } else if (error?.statusCode === 404) {
      message = "Board not found";
    }

    sendJson(socket, { type: "MESSAGE_ERROR", message });
  }
};
