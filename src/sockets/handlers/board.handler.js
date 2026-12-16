import { validateBoardAccess } from "../../usecases/message.usecase.js";
import {
  getActiveUsers,
  joinBoardRoom,
  leaveBoardRoom,
  broadcastToBoard,
} from "../rooms/boardRooms.js";
import { sendJson } from "../socketUtils.js";

export const handleJoinBoard = async (socket, state, boardId) => {
  if (!boardId) {
    sendJson(socket, { type: "ERROR", message: "Board ID required" });
    return;
  }

  try {
    await validateBoardAccess(state.user._id, boardId);
  } catch (error) {
    const message =
      error?.statusCode === 403
        ? "You must be an active member of this board"
        : error?.statusCode === 404
          ? "Board not found"
          : "Unable to join board";
    sendJson(socket, { type: "ERROR", message });
    return;
  }

  if (state.currentBoardId && state.currentBoardId !== boardId) {
    leaveBoardRoom(state.currentBoardId, socket, state.user);
  }

  state.currentBoardId = boardId;
  const { room, userId, isFirstSocket } = joinBoardRoom(
    boardId,
    socket,
    state.user
  );

  sendJson(socket, {
    type: "ACTIVE_USERS",
    users: getActiveUsers(boardId),
  });

  if (isFirstSocket) {
    for (const [otherUserId, otherEntry] of room.entries()) {
      if (otherUserId === userId) continue;
      for (const otherSocket of otherEntry.sockets) {
        sendJson(otherSocket, {
          type: "USER_JOINED",
          user: {
            id: userId,
            name: state.user.name,
          },
        });
      }
    }
  }
};

export const handleLeaveBoard = (socket, state, boardId) => {
  const boardIdToLeave = state.currentBoardId || boardId;
  if (!boardIdToLeave) return;

  if (boardId && boardId !== boardIdToLeave) return;

  leaveBoardRoom(boardIdToLeave, socket, state.user);
  if (state.currentBoardId === boardIdToLeave) {
    state.currentBoardId = null;
  }
};
