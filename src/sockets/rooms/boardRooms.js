import { sendJson } from "../socketUtils.js";

const boardRooms = new Map();

export const getBoardRoom = (boardId) => boardRooms.get(boardId) || null;

export const joinBoardRoom = (boardId, socket, user) => {
  if (!boardRooms.has(boardId)) {
    boardRooms.set(boardId, new Map());
  }

  const room = boardRooms.get(boardId);
  const userId = user._id.toString();
  const isFirstSocket = !room.has(userId) || room.get(userId).sockets.size === 0;

  if (!room.has(userId)) {
    room.set(userId, {
      user: { id: userId, name: user.name },
      sockets: new Set(),
    });
  }

  const alreadyJoined = room.get(userId).sockets.has(socket);
  room.get(userId).sockets.add(socket);

  return { room, userId, isFirstSocket: isFirstSocket && !alreadyJoined };
};

export const leaveBoardRoom = (boardId, socket, user) => {
  if (!boardId || !user) return;

  const room = boardRooms.get(boardId);
  if (!room) return;

  const userId = user._id.toString();
  const userEntry = room.get(userId);
  if (!userEntry) return;

  userEntry.sockets.delete(socket);

  if (userEntry.sockets.size === 0) {
    room.delete(userId);
    broadcastToBoard(boardId, {
      type: "USER_LEFT",
      user: { id: userId, name: user.name },
    });
  }

  if (room.size === 0) {
    boardRooms.delete(boardId);
  }
};

export const getActiveUsers = (boardId) => {
  const room = boardRooms.get(boardId);
  if (!room) return [];
  return Array.from(room.values()).map((entry) => entry.user);
};

export const broadcastToBoard = (boardId, payload) => {
  const room = boardRooms.get(boardId);
  if (!room) return;

  for (const entry of room.values()) {
    for (const socket of entry.sockets) {
      sendJson(socket, payload);
    }
  }
};
